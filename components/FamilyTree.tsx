import React, { useEffect, useRef, useState } from 'react';
import * as d3 from 'd3';
import { FamilyMember, Gender } from '../types';
import { useLanguage } from '../contexts/LanguageContext';
import { formatName } from '../utils/textUtils';

interface FamilyTreeProps {
  members: FamilyMember[];
  onMemberClick: (member: FamilyMember) => void;
  searchTerm?: string;
  isDarkMode?: boolean;
}

const FamilyTree: React.FC<FamilyTreeProps> = ({ members, onMemberClick, searchTerm, isDarkMode }) => {
  const svgRef = useRef<SVGSVGElement>(null);
  const wrapperRef = useRef<HTMLDivElement>(null);
  const [dimensions, setDimensions] = useState({ width: 0, height: 0 }); // Init 0 to trigger update
  const [collapsedIds, setCollapsedIds] = useState<Set<string>>(new Set());
  const { t, language } = useLanguage();

  // Resize observer
  useEffect(() => {
    if (wrapperRef.current) {
      const updateDim = () => {
          if (wrapperRef.current) {
              setDimensions({
                width: wrapperRef.current.clientWidth,
                height: wrapperRef.current.clientHeight
              });
          }
      };
      
      updateDim();
      window.addEventListener('resize', updateDim);
      return () => window.removeEventListener('resize', updateDim);
    }
  }, []);

  useEffect(() => {
    if (!svgRef.current || members.length === 0 || dimensions.width === 0) return;

    // 1. Prepare Data
    const data = JSON.parse(JSON.stringify(members)) as (FamilyMember & { spouse?: any, children?: any[], _children?: any[] })[];

    const rootMember = data.reduce((prev, curr) => {
       if (!prev.birthDate) return curr;
       if (!curr.birthDate) return prev;
       return new Date(prev.birthDate) < new Date(curr.birthDate) ? prev : curr;
    }, data[0]);

    if (!rootMember) return;

    // Recursive builder with collapse logic
    const buildTree = (parentId: string): any[] => {
      const children = data
          .filter(m => m.fatherId === parentId || m.motherId === parentId)
          .map(child => {
              const spouseId = child.spouseIds[0];
              const spouse = spouseId ? data.find(s => s.id === spouseId) : null;
              
              const node: any = {
                  ...child,
                  spouse: spouse,
              };

              // If collapsed, store children in _children to hide them in d3 hierarchy
              const grandChildren = buildTree(child.id);
              if (collapsedIds.has(child.id)) {
                  node._children = grandChildren;
                  node.children = null;
              } else {
                  node.children = grandChildren;
                  node._children = null; // Ensure we clear if expanding
              }
              
              return node;
          })
          .sort((a,b) => {
               if (!a.birthDate) return 1;
               if (!b.birthDate) return -1;
               return new Date(a.birthDate).getTime() - new Date(b.birthDate).getTime();
          });
      return children;
    };

    const rootData = {
        ...rootMember,
        spouse: rootMember.spouseIds[0] ? data.find(s => s.id === rootMember.spouseIds[0]) : null,
        children: buildTree(rootMember.id)
    };
    
    if (collapsedIds.has(rootData.id)) {
        rootData._children = rootData.children;
        rootData.children = null;
    }

    const d3Any = d3 as any;
    const root = d3Any.hierarchy(rootData);
    const { width, height } = dimensions;
    
    const svg = d3Any.select(svgRef.current);
    
    // Setup Zoom Group only once
    let g = svg.select("g.main-group");
    if (g.empty()) {
        g = svg.append("g").attr("class", "main-group");
        
        const zoom = d3Any.zoom()
          .scaleExtent([0.1, 3])
          .on("zoom", (event: any) => {
            g.attr("transform", event.transform);
          });
        
        svg.call(zoom);
    }

    // Tree Layout
    // Adjusted nodeSize to accommodate potential spouse nodes
    const cardWidth = 200;
    const cardHeight = 70;
    const spouseGap = 20;

    const treeLayout = d3Any.tree()
        .nodeSize([300, 220]) // Base size
        .separation((a: any, b: any) => {
            let sep = 1;
            // If the left node (a) has a spouse, we need significantly more space
            if (a.data.spouse) sep += 0.8; 
            // Also if b has a spouse, might need a bit more clearance depending on tree structure
            // Extra gap between cousins/different parents
            if (a.parent !== b.parent) sep += 0.5;
            return sep;
        });
    
    treeLayout(root);

    // Calculate Bounding Box to center the tree
    let minX = Infinity;
    let maxX = -Infinity;
    let minY = Infinity;
    let maxY = -Infinity;

    root.each((d: any) => {
        // We need to account for spouse width in the bounding box
        const nodeRight = d.x + (d.data.spouse ? cardWidth + spouseGap : 0);
        
        if (d.x < minX) minX = d.x;
        if (nodeRight > maxX) maxX = nodeRight;
        if (d.y < minY) minY = d.y;
        if (d.y > maxY) maxY = d.y;
    });

    // Add card width to bounds
    minX -= cardWidth / 2;
    maxX += cardWidth / 2;

    const treeWidth = maxX - minX;
    
    const transitionDuration = 750;

    // Check match function
    const isMatch = (d: any) => {
        if (!searchTerm) return true;
        const name = formatName(d.data.firstName, d.data.lastName, language).toLowerCase();
        let match = name.includes(searchTerm.toLowerCase());
        if (!match && d.data.spouse) {
             const spouseName = formatName(d.data.spouse.firstName, d.data.spouse.lastName, language).toLowerCase();
             match = spouseName.includes(searchTerm.toLowerCase());
        }
        return match;
    };

    // --- Links ---
    const links = g.selectAll(".link")
      .data(root.links(), (d: any) => `${d.source.data.id}-${d.target.data.id}`);

    links.enter().append("path")
      .attr("class", "link")
      .attr("fill", "none")
      .attr("stroke", isDarkMode ? "#475569" : "#cbd5e1")
      .attr("stroke-width", 2)
      .attr("d", d3Any.linkVertical()
          .source((d: any) => d.source)
          .target((d: any) => d.source) 
          .x((d: any) => d.x)
          .y((d: any) => d.y)
      )
      .attr("opacity", 0)
      .transition().duration(transitionDuration)
      .attr("opacity", (d: any) => (isMatch(d.source) && isMatch(d.target)) || !searchTerm ? 1 : 0.2)
      .attr("d", d3Any.linkVertical()
          .x((d: any) => d.x)
          .y((d: any) => d.y)
      );

    links.transition().duration(transitionDuration)
      .attr("stroke", isDarkMode ? "#475569" : "#cbd5e1")
      .attr("d", d3Any.linkVertical()
          .x((d: any) => d.x)
          .y((d: any) => d.y)
      )
      .attr("opacity", (d: any) => (isMatch(d.source) && isMatch(d.target)) || !searchTerm ? 1 : 0.2);

    links.exit()
      .transition().duration(transitionDuration)
      .attr("opacity", 0)
      .remove();

    // --- Nodes ---
    const nodes = g.selectAll(".node")
      .data(root.descendants(), (d: any) => d.data.id);

    const nodeEnter = nodes.enter().append("g")
      .attr("class", "node")
      .attr("transform", (d: any) => `translate(${d.x},${d.y - 20})`)
      .style("opacity", 0)
      .style("cursor", "pointer");

    // --- Helper to draw a Member Card ---
    const appendMemberCard = (selection: any, isSpouse = false) => {
        const xOffset = isSpouse ? (cardWidth/2 + spouseGap + cardWidth/2) : 0;
        
        const group = selection.append("g")
             .attr("transform", `translate(${xOffset}, 0)`)
             .on("click", (event: any, d: any) => {
                  event.stopPropagation();
                  // Check if clicking toggle button
                  if ((event.target as Element).classList.contains('toggle-btn')) {
                      toggleCollapse(d.data.id);
                      return;
                  }
                  
                  const member = isSpouse ? d.data.spouse : d.data;
                  if (member) onMemberClick(member);
             });

        // Background Rect
        group.append("rect")
          .attr("x", -cardWidth / 2)
          .attr("y", -cardHeight / 2)
          .attr("width", cardWidth)
          .attr("height", cardHeight)
          .attr("rx", 8)
          .attr("class", isSpouse ? "spouse-bg" : "node-bg")
          .attr("stroke-width", 2);

        // Photo Circle
        group.append("circle")
            .attr("cx", -cardWidth/2 + 35)
            .attr("cy", 0)
            .attr("r", 20)
            .attr("class", "photo-bg")
            .attr("fill", isDarkMode ? "#334155" : "#e2e8f0");
        
        // Initial Letter
        group.append("text")
            .attr("x", -cardWidth/2 + 35)
            .attr("y", 6)
            .attr("text-anchor", "middle")
            .attr("font-size", "14px")
            .attr("fill", "#64748b")
            .text((d: any) => {
                const mem = isSpouse ? d.data.spouse : d.data;
                return mem?.firstName?.[0] || '?';
            });
        
        // Photo Image (if exists)
        // Note: D3 image handling is tricky with dynamic data if not careful, keeping it simple for now
        // If we wanted images, we'd add an image element here if photoUrl exists.

        // Name
        group.append("text")
          .attr("x", -cardWidth / 2 + 70)
          .attr("y", -5)
          .attr("text-anchor", "start")
          .attr("font-size", "14px")
          .attr("font-weight", "bold")
          .attr("class", "node-name")
          .text((d: any) => {
              const mem = isSpouse ? d.data.spouse : d.data;
              const name = formatName(mem?.firstName, mem?.lastName, language);
              return name.length > 18 ? name.substring(0, 16) + "..." : name;
          });

        // Dates
        group.append("text")
          .attr("x", -cardWidth / 2 + 70)
          .attr("y", 15)
          .attr("text-anchor", "start")
          .attr("font-size", "11px")
          .attr("class", "node-date")
          .text((d: any) => {
            const mem = isSpouse ? d.data.spouse : d.data;
            if (!mem) return "";
            const b = mem.birthDate ? new Date(mem.birthDate).getFullYear() : '?';
            const d_date = mem.isAlive ? '' : (mem.deathDate ? ` - ${new Date(mem.deathDate).getFullYear()}` : ' - ?');
            return `${b}${d_date}`;
          });

        return group;
    };

    // Draw Main Member
    appendMemberCard(nodeEnter, false);

    // Draw Spouse (if exists)
    // We filter which nodes have spouses inside the D3 selection logic effectively by checking data
    nodeEnter.each(function(d: any) {
        if (d.data.spouse) {
            const el = d3Any.select(this);
            
            // Connection Line
            el.append("line")
                .attr("x1", cardWidth/2)
                .attr("y1", 0)
                .attr("x2", cardWidth/2 + spouseGap)
                .attr("y2", 0)
                .attr("stroke", isDarkMode ? "#475569" : "#cbd5e1")
                .attr("stroke-width", 2);

            // Spouse Card
            appendMemberCard(el, true);
        }
    });

    // Collapse/Expand Button (Circle) - Attached to Main Node Center Bottom
    const toggleBtn = nodeEnter.append("g")
        .attr("class", "toggle-group")
        .attr("transform", `translate(0, ${cardHeight/2 + 8})`)
        .style("cursor", "pointer")
        .style("opacity", (d: any) => (d.data.children || d.data._children || (d.data.children && d.data.children.length > 0)) ? 1 : 0)
        .on("click", (event: any, d: any) => {
            event.stopPropagation();
            toggleCollapse(d.data.id);
        });

    toggleBtn.append("circle")
        .attr("r", 10)
        .attr("stroke-width", 1)
        .attr("class", "toggle-btn");

    toggleBtn.append("text")
        .attr("dy", 4)
        .attr("text-anchor", "middle")
        .attr("font-size", "12px")
        .attr("font-weight", "bold")
        .attr("fill", "#64748b")
        .attr("class", "toggle-btn pointer-events-none")
        .text((d: any) => collapsedIds.has(d.data.id) ? "+" : "-");

    const nodeUpdate = nodeEnter.merge(nodes);

    // Styling Update function
    nodeUpdate.each(function(d: any) {
        const el = d3Any.select(this);
        const match = isMatch(d);
        
        el.style("opacity", match || !searchTerm ? 1 : 0.3);

        const updateCardStyle = (bgClass: string, member: FamilyMember) => {
             const rect = el.select(`rect.${bgClass}`);
             if (isDarkMode) {
                 rect.attr("fill", "#1e293b") 
                     .attr("stroke", match && searchTerm ? "#fbbf24" : (member.gender === Gender.MALE ? '#334155' : '#334155')); 
             } else {
                 rect.attr("fill", member.gender === Gender.MALE ? '#eff6ff' : '#fdf2f8')
                     .attr("stroke", match && searchTerm ? "#fbbf24" : (member.gender === Gender.MALE ? '#bfdbfe' : '#fbcfe8'));
             }
        };

        // Update Main
        updateCardStyle("node-bg", d.data);
        
        // Update Spouse
        if (d.data.spouse) {
            updateCardStyle("spouse-bg", d.data.spouse);
        }

        // Text Colors
        el.selectAll("text.node-name").attr("fill", isDarkMode ? "#f1f5f9" : "#1e293b");
        el.selectAll("text.node-date").attr("fill", isDarkMode ? "#94a3b8" : "#64748b");
        
        // Toggle Button
        const tBtn = el.select(".toggle-btn");
        tBtn.attr("fill", isDarkMode ? "#1e293b" : "#ffffff")
            .attr("stroke", isDarkMode ? "#475569" : "#94a3b8");
        
        el.select(".photo-bg").attr("fill", isDarkMode ? "#334155" : "#e2e8f0");
    });

    nodeUpdate.transition().duration(transitionDuration)
      .attr("transform", (d: any) => `translate(${d.x},${d.y})`);

    nodeUpdate.select(".toggle-group")
        .style("opacity", (d: any) => {
            const hasKids = (d.data.children && d.data.children.length > 0) || (d.data._children && d.data._children.length > 0);
            return hasKids ? 1 : 0;
        })
        .select("text")
        .text((d: any) => collapsedIds.has(d.data.id) ? "+" : "-");

    nodes.exit()
      .transition().duration(transitionDuration)
      .attr("transform", (d: any) => `translate(${d.x},${d.y + 20})`)
      .style("opacity", 0)
      .remove();

    // Remove old spouse groups if they existed from previous version to clean up
    nodeUpdate.selectAll(".spouse-group").remove();

    if (!svg.attr("data-centered")) {
         svg.attr("data-centered", "true");
         const zoom = d3Any.zoom().on("zoom", (event: any) => g.attr("transform", event.transform));
         // Initial scale calculation might need adjustment based on new width
         const scale = Math.min(0.8, width / (treeWidth + 100));
         // Center X needs to account for the tree width which might be asymmetric now
         const centerX = (minX + maxX) / 2;
         svg.call(zoom.transform, d3Any.zoomIdentity.translate(width/2 - centerX * scale, 50).scale(scale));
    }

  }, [members, dimensions, collapsedIds, onMemberClick, searchTerm, isDarkMode, language]);

  const toggleCollapse = (id: string) => {
      setCollapsedIds(prev => {
          const next = new Set(prev);
          if (next.has(id)) {
              next.delete(id);
          } else {
              next.add(id);
          }
          return next;
      });
  };

  return (
    <div ref={wrapperRef} className="w-full h-full bg-slate-50 dark:bg-slate-900 overflow-hidden relative border border-slate-200 dark:border-slate-800 rounded-xl shadow-inner transition-colors duration-200">
      <svg ref={svgRef} width="100%" height="100%" className="cursor-grab active:cursor-grabbing"></svg>
      <div className="absolute bottom-4 right-4 bg-white/80 dark:bg-slate-800/80 backdrop-blur p-2 rounded-lg text-xs text-slate-500 dark:text-slate-400 shadow border dark:border-slate-700 pointer-events-none select-none">
        {t('tree.scrollZoom')}
      </div>
    </div>
  );
};

export default FamilyTree;