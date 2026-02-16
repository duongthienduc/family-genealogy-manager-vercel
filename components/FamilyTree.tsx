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
  const [dimensions, setDimensions] = useState({ width: 0, height: 0 });
  const [collapsedIds, setCollapsedIds] = useState<Set<string>>(new Set());
  const { t, language } = useLanguage();

  // Resize observer to ensure the SVG fills the container
  useEffect(() => {
    if (wrapperRef.current) {
      const resizeObserver = new ResizeObserver((entries) => {
          for (const entry of entries) {
              const { width, height } = entry.contentRect;
              // Only update if dimensions actually change and are non-zero
              if (width > 0 && height > 0) {
                  setDimensions({ width, height });
              }
          }
      });
      
      resizeObserver.observe(wrapperRef.current);
      return () => resizeObserver.disconnect();
    }
  }, []);

  useEffect(() => {
    if (!svgRef.current || members.length === 0 || dimensions.width === 0) return;

    // 1. Prepare Data Deep Copy
    const data = JSON.parse(JSON.stringify(members)) as (FamilyMember & { spouse?: any, children?: any[], _children?: any[] })[];

    // 2. Advanced Root Selection Strategy
    // The goal is to find the "true" ancestor. 
    // Heuristic:
    // 1. Must have no parents (fatherId null AND motherId null).
    // 2. Should preferably NOT be a spouse of someone who HAS parents (this avoids picking married-ins as roots).
    // 3. Among valid candidates, prioritize Males (traditional patronymic trees) or oldest birth date.
    
    // Helper: Check if a member is a spouse of someone who has parents in the tree
    const isSpouseOfChild = (m: FamilyMember) => {
        return m.spouseIds.some(spouseId => {
            const spouse = members.find(x => x.id === spouseId);
            return spouse && (spouse.fatherId || spouse.motherId);
        });
    };

    const candidates = data.filter(m => !m.fatherId && !m.motherId);
    
    // Filter out "married-in" spouses if possible
    let primaryCandidates = candidates.filter(m => !isSpouseOfChild(m));
    
    // If filtering removed everyone (e.g. disconnected graph or circular), revert to all candidates
    if (primaryCandidates.length === 0) primaryCandidates = candidates;

    // Sort candidates: Male first, then by Birth Date
    primaryCandidates.sort((a, b) => {
        if (a.gender === Gender.MALE && b.gender !== Gender.MALE) return -1;
        if (a.gender !== Gender.MALE && b.gender === Gender.MALE) return 1;
        
        const dateA = a.birthDate ? new Date(a.birthDate).getTime() : Infinity;
        const dateB = b.birthDate ? new Date(b.birthDate).getTime() : Infinity;
        return dateA - dateB;
    });

    // Default fallback if logic fails
    const rootMember = primaryCandidates[0] || data[0];

    if (!rootMember) return;

    // Recursive builder with collapse logic
    const buildTree = (parentId: string): any[] => {
      const children = data
          .filter(m => m.fatherId === parentId || m.motherId === parentId)
          .map(child => {
              // Find spouse for this child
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
               // Sort siblings by birth date
               if (!a.birthDate) return 1;
               if (!b.birthDate) return -1;
               return new Date(a.birthDate).getTime() - new Date(b.birthDate).getTime();
          });
      return children;
    };

    // Construct Root Data
    // Root might also have a spouse who is not in the tree as a child
    const rootSpouseId = rootMember.spouseIds[0];
    const rootSpouse = rootSpouseId ? data.find(s => s.id === rootSpouseId) : null;

    const rootData = {
        ...rootMember,
        spouse: rootSpouse,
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
    svg.selectAll("*").remove(); // Clear previous render

    const g = svg.append("g").attr("class", "main-group");
        
    const zoom = d3Any.zoom()
        .scaleExtent([0.1, 3])
        .on("zoom", (event: any) => {
        g.attr("transform", event.transform);
        });
    
    svg.call(zoom);

    // Tree Layout Configuration
    const cardHeight = 70;
    const spouseGap = 20;

    // --- Dynamic Width Calculation ---
    const ctx = document.createElement("canvas").getContext("2d");
    if (ctx) ctx.font = "bold 14px Inter, sans-serif";

    // Pre-calculate widths for all nodes
    root.each((d: any) => {
        const getName = (m: any) => formatName(m.firstName, m.lastName, language);
        
        // 1. Measure Main Member
        const mainName = getName(d.data);
        const mainTextWidth = ctx ? ctx.measureText(mainName).width : mainName.length * 8;
        // Base width 200, but expand if text is long. 
        // 80px = 70px (left offset for text) + 10px (right padding)
        d.mainWidth = Math.max(200, Math.ceil(mainTextWidth + 85)); 
        
        // 2. Measure Spouse Member (if exists)
        if (d.data.spouse) {
            const spouseName = getName(d.data.spouse);
            const spouseTextWidth = ctx ? ctx.measureText(spouseName).width : spouseName.length * 8;
            d.spouseWidth = Math.max(200, Math.ceil(spouseTextWidth + 85));
        }

        // 3. Store Dimensions for Layout
        // d.leftDimension: Distance from center (d.x) to left edge
        // d.rightDimension: Distance from center (d.x) to right edge
        
        d.leftDimension = d.mainWidth / 2;
        d.rightDimension = d.mainWidth / 2 + (d.data.spouse ? (spouseGap + d.spouseWidth) : 0);
    });

    const treeLayout = d3Any.tree()
        .nodeSize([1, 250]) // x=1 enables raw pixel separation, y=250 vertical spacing
        .separation((a: any, b: any) => {
            const gap = 20;
            const extra = a.parent === b.parent ? 0 : 40; // Extra gap for cousins
            // Distance required = right extent of A + left extent of B
            return a.rightDimension + b.leftDimension + gap + extra;
        });
    
    treeLayout(root);

    // Calculate Bounding Box to center the tree
    let minX = Infinity;
    let maxX = -Infinity;
    let minY = Infinity;
    let maxY = -Infinity;

    root.each((d: any) => {
        const leftBound = d.x - d.leftDimension;
        const rightBound = d.x + d.rightDimension;
        
        if (leftBound < minX) minX = leftBound;
        if (rightBound > maxX) maxX = rightBound;
        if (d.y < minY) minY = d.y;
        if (d.y > maxY) maxY = d.y;
    });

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
    // Use curved links for better aesthetic
    const links = g.selectAll(".link")
      .data(root.links())
      .enter().append("path")
      .attr("class", "link")
      .attr("fill", "none")
      .attr("stroke", isDarkMode ? "#475569" : "#cbd5e1")
      .attr("stroke-width", 2)
      .attr("d", d3Any.linkVertical()
          .source((d: any) => d.source)
          .target((d: any) => d.target) 
          .x((d: any) => d.x)
          .y((d: any) => d.y)
      )
      .attr("opacity", (d: any) => (isMatch(d.source) && isMatch(d.target)) || !searchTerm ? 1 : 0.2);


    // --- Nodes ---
    const nodes = g.selectAll(".node")
      .data(root.descendants())
      .enter().append("g")
      .attr("class", "node")
      .attr("transform", (d: any) => `translate(${d.x},${d.y})`)
      .style("opacity", (d: any) => isMatch(d) || !searchTerm ? 1 : 0.3)
      .style("cursor", "pointer");

    // --- Helper to draw a Member Card ---
    const appendMemberCard = (selection: any, isSpouse = false) => {
        
        const group = selection.append("g")
             .attr("transform", function(d: any) {
                 if (!isSpouse) return "translate(0,0)";
                 // Calculate offset for spouse based on dynamic widths
                 const offset = d.mainWidth / 2 + spouseGap + d.spouseWidth / 2;
                 return `translate(${offset}, 0)`;
             })
             .on("click", (event: any, d: any) => {
                  event.stopPropagation();
                  if ((event.target as Element).classList.contains('toggle-btn')) {
                      toggleCollapse(d.data.id);
                      return;
                  }
                  const member = isSpouse ? d.data.spouse : d.data;
                  if (member) onMemberClick(member);
             });
        
        // Helper to get width for current card context
        // We use a function to read from datum because 'd' in callback is the node data
        const getWidth = (d: any) => isSpouse ? d.spouseWidth : d.mainWidth;

        // Background Rect
        group.append("rect")
          .attr("x", (d: any) => -getWidth(d) / 2)
          .attr("y", -cardHeight / 2)
          .attr("width", (d: any) => getWidth(d))
          .attr("height", cardHeight)
          .attr("rx", 8)
          .attr("class", isSpouse ? "spouse-bg" : "node-bg")
          .attr("stroke-width", 2)
          .attr("fill", (d: any) => {
              const mem = isSpouse ? d.data.spouse : d.data;
              if (isDarkMode) return "#1e293b";
              return mem?.gender === Gender.MALE ? '#eff6ff' : '#fdf2f8';
          })
          .attr("stroke", (d: any) => {
              const mem = isSpouse ? d.data.spouse : d.data;
              if (isDarkMode) return mem?.gender === Gender.MALE ? '#334155' : '#334155';
              return mem?.gender === Gender.MALE ? '#bfdbfe' : '#fbcfe8';
          });

        // Photo Circle
        group.append("circle")
            .attr("cx", (d: any) => -getWidth(d) / 2 + 35)
            .attr("cy", 0)
            .attr("r", 20)
            .attr("class", "photo-bg")
            .attr("fill", isDarkMode ? "#334155" : "#e2e8f0");
        
        // Initial Letter (Fallback)
        group.append("text")
            .attr("x", (d: any) => -getWidth(d) / 2 + 35)
            .attr("y", 6)
            .attr("text-anchor", "middle")
            .attr("font-size", "14px")
            .attr("fill", "#64748b")
            .text((d: any) => {
                const mem = isSpouse ? d.data.spouse : d.data;
                return mem?.firstName?.[0] || '?';
            });
            
        // Image if available
        group.each(function(d: any) {
            const mem = isSpouse ? d.data.spouse : d.data;
            if (mem && mem.photoUrl) {
                const width = getWidth(d);
                const uniqueId = `clip-${mem.id}-${isSpouse ? 's' : 'm'}`;
                const g = d3Any.select(this);
                
                g.append("clipPath")
                    .attr("id", uniqueId)
                    .append("circle")
                    .attr("cx", -width/2 + 35)
                    .attr("cy", 0)
                    .attr("r", 20);
                
                g.append("image")
                    .attr("xlink:href", mem.photoUrl)
                    .attr("x", -width/2 + 15)
                    .attr("y", -20)
                    .attr("width", 40)
                    .attr("height", 40)
                    .attr("preserveAspectRatio", "xMidYMid slice")
                    .attr("clip-path", `url(#${uniqueId})`);
            }
        });

        // Name
        group.append("text")
          .attr("x", (d: any) => -getWidth(d) / 2 + 70)
          .attr("y", -5)
          .attr("text-anchor", "start")
          .attr("font-size", "14px")
          .attr("font-weight", "bold")
          .attr("fill", isDarkMode ? "#f1f5f9" : "#1e293b")
          .text((d: any) => {
              const mem = isSpouse ? d.data.spouse : d.data;
              const name = formatName(mem?.firstName, mem?.lastName, language);
              return name; // No truncation
          });

        // Dates
        group.append("text")
          .attr("x", (d: any) => -getWidth(d) / 2 + 70)
          .attr("y", 15)
          .attr("text-anchor", "start")
          .attr("font-size", "11px")
          .attr("fill", isDarkMode ? "#94a3b8" : "#64748b")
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
    appendMemberCard(nodes, false);

    // Draw Spouse (if exists)
    nodes.each(function(d: any) {
        if (d.data.spouse) {
            const el = d3Any.select(this);
            // Connection Line
            // Line goes from center of main node to center of spouse node?
            // Actually, we want a small bridge between the two cards.
            // Main card right edge: d.mainWidth/2
            // Spouse card left edge: d.mainWidth/2 + spouseGap
            // We draw a line in the gap.
            
            el.append("line")
                .attr("x1", d.mainWidth / 2)
                .attr("y1", 0)
                .attr("x2", d.mainWidth / 2 + spouseGap)
                .attr("y2", 0)
                .attr("stroke", isDarkMode ? "#475569" : "#cbd5e1")
                .attr("stroke-width", 2);

            // Spouse Card
            appendMemberCard(el, true);
        }
    });

    // Collapse/Expand Button
    const toggleBtn = nodes.append("g")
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
        .attr("fill", isDarkMode ? "#1e293b" : "#ffffff")
        .attr("stroke", isDarkMode ? "#475569" : "#94a3b8")
        .attr("class", "toggle-btn");

    toggleBtn.append("text")
        .attr("dy", 4)
        .attr("text-anchor", "middle")
        .attr("font-size", "12px")
        .attr("font-weight", "bold")
        .attr("fill", "#64748b")
        .attr("class", "toggle-btn pointer-events-none")
        .text((d: any) => collapsedIds.has(d.data.id) ? "+" : "-");

    // Initial Zoom/Pan to Center
    // Only center if we haven't manually panned yet (tracked via state or attribute)
    // For this implementation, we re-center on data/dimension change for simplicity
    if (treeWidth > 0) {
        const scale = Math.min(0.8, width / (treeWidth + 100));
        // Center of the tree content
        const centerX = (minX + maxX) / 2;
        // Translate center of tree to center of screen
        const tX = width/2 - centerX * scale;
        const tY = 50; // Padding top

        svg.call(zoom.transform, d3Any.zoomIdentity.translate(tX, tY).scale(scale));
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
      <svg ref={svgRef} width="100%" height="100%" className="cursor-grab active:cursor-grabbing block"></svg>
      <div className="absolute bottom-4 right-4 bg-white/80 dark:bg-slate-800/80 backdrop-blur p-2 rounded-lg text-xs text-slate-500 dark:text-slate-400 shadow border dark:border-slate-700 pointer-events-none select-none">
        {t('tree.scrollZoom')}
      </div>
    </div>
  );
};

export default FamilyTree;