import React, { useEffect, useRef, useState, useImperativeHandle, forwardRef } from 'react';
import * as d3 from 'd3';
import { FamilyMember, Gender } from '../../types';
import { useLanguage } from '../../contexts/LanguageContext';
import { formatName, normalizeSearchText } from '../../utils/textUtils';
import { getThumbnailUrl } from '../../utils/imageUtils';
import TreeControls from './TreeControls';

interface FamilyTreeProps {
  members: FamilyMember[];
  onMemberClick: (member: FamilyMember) => void;
  searchTerm?: string;
  isDarkMode?: boolean;
}

export interface FamilyTreeRef {
    exportPng: () => Promise<void>;
}

// Helper to convert URL to Base64
const urlToBase64 = async (url: string): Promise<string> => {
    if (url.startsWith('data:')) return url;
    
    try {
        const response = await fetch(url);
        // Ensure we got a valid image response
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        const blob = await response.blob();
        return new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.onloadend = () => {
                if (reader.result && typeof reader.result === 'string') {
                    resolve(reader.result);
                } else {
                    reject(new Error("Empty result"));
                }
            };
            reader.onerror = reject;
            reader.readAsDataURL(blob);
        });
    } catch (e) {
        console.warn("Failed to convert image for export", url, e);
        return "";
    }
};

const FamilyTree = forwardRef<FamilyTreeRef, FamilyTreeProps>(({ members, onMemberClick, searchTerm, isDarkMode }, ref) => {
  const svgRef = useRef<SVGSVGElement>(null);
  const wrapperRef = useRef<HTMLDivElement>(null);
  const [dimensions, setDimensions] = useState({ width: 0, height: 0 });
  const [collapsedIds, setCollapsedIds] = useState<Set<string>>(new Set());
  const { t, language } = useLanguage();
  
  // Zoom state handler for programmatic control
  const [zoomTransform, setZoomTransform] = useState<d3.ZoomTransform>(d3.zoomIdentity);
  const d3ZoomRef = useRef<d3.ZoomBehavior<SVGSVGElement, unknown> | null>(null);

  // Expose exportPng method to parent
  useImperativeHandle(ref, () => ({
      exportPng: async () => {
          if (!svgRef.current) {
              console.error("Export failed: SVG ref is null");
              return;
          }
          
          try {
              const svg = svgRef.current;
              
              // 1. Get the bounds of the actual content
              const g = d3.select(svg).select('.main-group').node() as SVGGElement | null;
              if (!g) {
                  console.error("Export failed: Main group not found");
                  return;
              }
              
              const bbox = g.getBBox();
              if (bbox.width === 0 || bbox.height === 0) {
                   console.error("Export failed: Content is empty");
                   return;
              }

              const padding = 40; 
              const scale = 2; // High-res
              
              // 2. Clone the SVG to manipulate it
              const clone = svg.cloneNode(true) as SVGSVGElement;
              
              // CRITICAL FIX 1: Explicitly set namespaces
              clone.setAttribute("xmlns", "http://www.w3.org/2000/svg");
              clone.setAttribute("xmlns:xlink", "http://www.w3.org/1999/xlink");
              
              const d3Clone = d3.select(clone);
              
              // 3. Reset transform on clone
              d3Clone.select('.main-group')
                 .attr('transform', `translate(${-bbox.x + padding}, ${-bbox.y + padding})`);
                 
              // 4. Set dimensions with explicit units (px) to satisfy strict parsers
              const width = bbox.width + padding * 2;
              const height = bbox.height + padding * 2;
              
              clone.setAttribute("width", `${width}px`);
              clone.setAttribute("height", `${height}px`);
              // Setting viewBox helps ensure content scales correctly
              clone.setAttribute("viewBox", `0 0 ${width} ${height}`);
              
              d3Clone.style('background-color', isDarkMode ? '#0f172a' : '#f8fafc');
              // Use generic font to avoid webfont loading issues in secure context
              d3Clone.style('font-family', 'sans-serif');

              // 5. Embed images as Base64
              const images = clone.querySelectorAll('image');
              const imagePromises = Array.from(images).map(async (img) => {
                  const href = img.getAttribute('href') || img.getAttribute('xlink:href');
                  
                  // Clean up attributes that might confuse the parser or be redundant
                  img.removeAttribute('crossorigin');
                  
                  if (href) {
                      const base64 = await urlToBase64(href);
                      if (base64) {
                          // Set both for maximum compatibility
                          img.setAttribute('href', base64);
                          img.setAttribute('xlink:href', base64);
                      } else {
                          // Failed to load: Remove the image so the canvas doesn't get tainted or break
                          img.remove();
                      }
                  } else {
                      img.remove();
                  }
              });
              
              await Promise.all(imagePromises);

              // 6. Serialize
              const serializer = new XMLSerializer();
              let svgString = serializer.serializeToString(clone);
              
              // CRITICAL FIX 2: Add XML Declaration
              if (!svgString.startsWith('<?xml')) {
                  svgString = '<?xml version="1.0" encoding="UTF-8" standalone="no"?>\n' + svgString;
              }
              
              // 7. Create Blob -> URL -> Image -> Canvas
              const blob = new Blob([svgString], {type: 'image/svg+xml;charset=utf-8'});
              const url = URL.createObjectURL(blob);
              
              const img = new Image();
              
              img.onload = () => {
                  try {
                      const canvas = document.createElement('canvas');
                      canvas.width = width * scale;
                      canvas.height = height * scale;
                      const ctx = canvas.getContext('2d');
                      
                      if (ctx) {
                          // Fill background explicitly because transparent SVG might turn black
                          ctx.fillStyle = isDarkMode ? '#0f172a' : '#f8fafc';
                          ctx.fillRect(0, 0, canvas.width, canvas.height);
                          
                          ctx.scale(scale, scale);
                          ctx.drawImage(img, 0, 0);
                          
                          try {
                              const pngUrl = canvas.toDataURL('image/png');
                              const link = document.createElement('a');
                              link.href = pngUrl;
                              link.download = `family-tree-${new Date().toISOString().split('T')[0]}.png`;
                              document.body.appendChild(link);
                              link.click();
                              document.body.removeChild(link);
                          } catch (secErr) {
                              console.error("Canvas Security Error during export:", secErr);
                              alert("Export blocked: Browser security prevented the image download.");
                          }
                      }
                  } catch (err) {
                      console.error("Canvas drawing error:", err);
                  } finally {
                      URL.revokeObjectURL(url);
                  }
              };
              
              img.onerror = (e) => {
                  console.error("Failed to load SVG into Image. Verify SVG validity.", e);
                  // Debug: Log the SVG string to see what's wrong (truncated)
                  console.debug("SVG String start:", svgString.substring(0, 500));
                  URL.revokeObjectURL(url);
                  alert("Export failed: The family tree layout could not be converted to an image.");
              };

              img.src = url;

          } catch (e) {
              console.error("Export process failed:", e);
          }
      }
  }));

  // Resize observer to ensure the SVG fills the container
  useEffect(() => {
    if (wrapperRef.current) {
      const resizeObserver = new ResizeObserver((entries) => {
          for (const entry of entries) {
              const { width, height } = entry.contentRect;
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

    // 2. Root Selection
    const isSpouseOfChild = (m: FamilyMember) => {
        return m.spouseIds.some(spouseId => {
            const spouse = members.find(x => x.id === spouseId);
            return spouse && (spouse.fatherId || spouse.motherId);
        });
    };

    const candidates = data.filter(m => !m.fatherId && !m.motherId);
    let primaryCandidates = candidates.filter(m => !isSpouseOfChild(m));
    if (primaryCandidates.length === 0) primaryCandidates = candidates;

    primaryCandidates.sort((a, b) => {
        if (a.gender === Gender.MALE && b.gender !== Gender.MALE) return -1;
        if (a.gender !== Gender.MALE && b.gender === Gender.MALE) return 1;
        const dateA = a.birthDate ? new Date(a.birthDate).getTime() : Infinity;
        const dateB = b.birthDate ? new Date(b.birthDate).getTime() : Infinity;
        return dateA - dateB;
    });

    const rootMember = primaryCandidates[0] || data[0];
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

              const grandChildren = buildTree(child.id);
              if (collapsedIds.has(child.id)) {
                  node._children = grandChildren;
                  node.children = null;
              } else {
                  node.children = grandChildren;
                  node._children = null;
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
    svg.selectAll("*").remove(); 

    const g = svg.append("g").attr("class", "main-group");
    
    // Immediately restore the previous transform state to the new 'g'
    // so the tree doesn't jump visibly if this is a re-render.
    g.attr("transform", zoomTransform.toString());
        
    const zoom = d3Any.zoom()
        .scaleExtent([0.1, 3])
        .on("zoom", (event: any) => {
            g.attr("transform", event.transform);
            setZoomTransform(event.transform);
        });
    
    d3ZoomRef.current = zoom;
    svg.call(zoom);

    // Tree Layout Configuration
    const cardHeight = 130; 
    const minCardWidth = 180; 
    const spouseGap = 50; 

    // --- Dynamic Width Calculation ---
    const ctx = document.createElement("canvas").getContext("2d");
    if (ctx) ctx.font = "bold 14px Inter, sans-serif";

    root.each((d: any) => {
        const getName = (m: any) => formatName(m.firstName, m.lastName, language);
        
        const mainName = getName(d.data);
        const mainTextWidth = ctx ? ctx.measureText(mainName).width : mainName.length * 8;
        d.mainWidth = Math.max(minCardWidth, Math.ceil(mainTextWidth + 60)); 
        
        if (d.data.spouse) {
            const spouseName = getName(d.data.spouse);
            const spouseTextWidth = ctx ? ctx.measureText(spouseName).width : spouseName.length * 8;
            d.spouseWidth = Math.max(minCardWidth, Math.ceil(spouseTextWidth + 60));
        }

        d.leftDimension = d.mainWidth / 2;
        d.rightDimension = d.mainWidth / 2 + (d.data.spouse ? (spouseGap + d.spouseWidth) : 0);
    });

    const treeLayout = d3Any.tree()
        .nodeSize([1, 220]) 
        .separation((a: any, b: any) => {
            const gap = 20;
            const extra = a.parent === b.parent ? 0 : 40; 
            return a.rightDimension + b.leftDimension + gap + extra;
        });
    
    treeLayout(root);

    // Calculate Bounds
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

    // Optimized Search Matching
    const normalizedSearchTerm = normalizeSearchText(searchTerm || '');
    const isMatch = (d: any) => {
        if (!normalizedSearchTerm) return true;
        
        const name = normalizeSearchText(formatName(d.data.firstName, d.data.lastName, language));
        let match = name.includes(normalizedSearchTerm);
        
        if (!match && d.data.spouse) {
             const spouseName = normalizeSearchText(formatName(d.data.spouse.firstName, d.data.spouse.lastName, language));
             match = spouseName.includes(normalizedSearchTerm);
        }
        return match;
    };

    // --- Improved Rounded Links ---
    // Helper for generating path with rounded corners
    const drawRoundedLink = (source: {x: number, y: number}, target: {x: number, y: number}, midY: number) => {
        const radius = 10; // Corner radius
        
        // Vertical down
        let path = `M${source.x},${source.y}`;
        
        // To vertical mid point (minus radius)
        path += ` L${source.x},${midY - radius}`;
        
        // Curve 1
        const directionX = target.x > source.x ? 1 : -1;
        path += ` Q${source.x},${midY} ${source.x + (radius * directionX)},${midY}`;
        
        // Horizontal to target x (minus radius)
        path += ` L${target.x - (radius * directionX)},${midY}`;
        
        // Curve 2
        path += ` Q${target.x},${midY} ${target.x},${midY + radius}`;
        
        // Vertical down to target
        path += ` L${target.x},${target.y}`;
        
        return path;
    };

    // Draw Links
    g.selectAll(".link")
      .data(root.links())
      .enter().append("path")
      .attr("class", "link")
      .attr("fill", "none")
      .attr("stroke", isDarkMode ? "#475569" : "#cbd5e1")
      .attr("stroke-width", 1.5)
      .attr("d", (d: any) => {
          const source = d.source;
          const target = d.target;
          
          let sourceX = source.x;
          let sourceY = source.y + cardHeight; // Bottom of card
          
          // Spouse connection logic
          if (source.data.spouse) {
             const spouseOffset = source.mainWidth / 2 + spouseGap + source.spouseWidth / 2;
             sourceX = source.x + spouseOffset / 2;
             sourceY = source.y + cardHeight / 2;
          }
          
          const targetX = target.x;
          const targetY = target.y;
          const cardBottomY = source.y + cardHeight;
          const midY = cardBottomY + (targetY - cardBottomY) / 2;

          // If straight vertical line (unlikely but possible)
          if (Math.abs(sourceX - targetX) < 1) {
              return `M${sourceX},${sourceY} V${targetY}`;
          }

          // Use improved rounded path
          return drawRoundedLink({x: sourceX, y: sourceY}, {x: targetX, y: targetY}, midY);
      })
      .attr("opacity", (d: any) => (isMatch(d.source) && isMatch(d.target)) || !searchTerm ? 1 : 0.1);


    // --- Nodes ---
    const nodes = g.selectAll(".node")
      .data(root.descendants())
      .enter().append("g")
      .attr("class", "node")
      .attr("transform", (d: any) => `translate(${d.x},${d.y})`)
      .style("opacity", (d: any) => isMatch(d) || !searchTerm ? 1 : 0.2)
      .style("cursor", "pointer")
      .style("transition", "opacity 0.3s ease");

    const appendMemberCard = (selection: any, isSpouse = false) => {
        
        const group = selection.append("g")
             .attr("transform", function(d: any) {
                 if (!isSpouse) return "translate(0,0)";
                 const offset = d.mainWidth / 2 + spouseGap + d.spouseWidth / 2;
                 return `translate(${offset}, 0)`;
             })
             .on("mousedown", (event: any) => event.stopPropagation())
             .on("touchstart", (event: any) => event.stopPropagation())
             .on("click", (event: any, d: any) => {
                  event.stopPropagation();
                  if ((event.target as Element).classList.contains('toggle-btn')) {
                      toggleCollapse(d.data.id);
                      return;
                  }
                  const member = isSpouse ? d.data.spouse : d.data;
                  if (member) onMemberClick(member);
             })
             // Hover effect handled via CSS logic in fill, but simple pointer
             .on("mouseover", function() {
                 d3Any.select(this).select("rect").attr("stroke-width", 2);
             })
             .on("mouseout", function() {
                 d3Any.select(this).select("rect").attr("stroke-width", 1);
             });
        
        const getWidth = (d: any) => isSpouse ? d.spouseWidth : d.mainWidth;

        // Card Shadow/Background
        group.append("rect")
          .attr("x", (d: any) => -getWidth(d) / 2)
          .attr("y", 0) 
          .attr("width", (d: any) => getWidth(d))
          .attr("height", cardHeight)
          .attr("rx", 20) // More rounded
          .attr("class", isSpouse ? "spouse-bg" : "node-bg")
          .attr("stroke-width", 1)
          .attr("fill", (d: any) => {
              // Enhanced gradients or colors
              const mem = isSpouse ? d.data.spouse : d.data;
              if (isDarkMode) return "#1e293b";
              // Subtle gradient based on gender for light mode
              return mem?.gender === Gender.MALE ? "url(#maleGradient)" : 
                     mem?.gender === Gender.FEMALE ? "url(#femaleGradient)" : "#ffffff";
          })
          .attr("stroke", (d: any) => {
              const mem = isSpouse ? d.data.spouse : d.data;
              if (isDarkMode) return mem?.gender === Gender.MALE ? '#3b82f6' : '#ec4899'; 
              return mem?.gender === Gender.MALE ? '#93c5fd' : '#f9a8d4';
          })
          .attr("filter", isDarkMode ? "" : "drop-shadow(0px 4px 6px rgba(0,0,0,0.05))");

        const avatarRadius = 28; 
        const avatarCenterY = 42; 

        // Avatar Circle
        const avatarGroup = group.append("g");
        
        avatarGroup.append("circle")
            .attr("cx", 0)
            .attr("cy", avatarCenterY)
            .attr("r", avatarRadius)
            .attr("fill", (d: any) => {
                const mem = isSpouse ? d.data.spouse : d.data;
                if (isDarkMode) return "#334155";
                return mem?.gender === Gender.MALE ? '#eff6ff' : '#fdf2f8';
            })
            .attr("stroke", (d: any) => {
                 const mem = isSpouse ? d.data.spouse : d.data;
                 if (isDarkMode) return "#475569";
                 return mem?.gender === Gender.MALE ? '#dbeafe' : '#fce7f3';
            })
            .attr("stroke-width", 1);
        
        // Initial if no photo
        avatarGroup.append("text")
            .attr("x", 0)
            .attr("y", avatarCenterY + 6)
            .attr("text-anchor", "middle")
            .attr("font-size", "18px")
            .attr("font-weight", "600")
            .attr("fill", "#64748b")
            .text((d: any) => {
                const mem = isSpouse ? d.data.spouse : d.data;
                return mem?.firstName?.[0] || '?';
            });
            
        // Photo Image
        group.each(function(d: any) {
            const mem = isSpouse ? d.data.spouse : d.data;
            if (mem && mem.photoUrl) {
                const thumbnailUrl = getThumbnailUrl(mem.photoUrl, 100, 100);
                const uniqueId = `clip-${mem.id}-${isSpouse ? 's' : 'm'}`;
                const g = d3Any.select(this);
                
                g.append("clipPath")
                    .attr("id", uniqueId)
                    .append("circle")
                    .attr("cx", 0)
                    .attr("cy", avatarCenterY)
                    .attr("r", avatarRadius);
                
                // Note: Using xlink:href for compatibility, but ensure crossOrigin is handled
                // upstream if extracting to canvas, or images might be lost in export if blocked by CORS.
                g.append("image")
                    .attr("xlink:href", thumbnailUrl)
                    .attr("x", -avatarRadius)
                    .attr("y", avatarCenterY - avatarRadius)
                    .attr("width", avatarRadius * 2)
                    .attr("height", avatarRadius * 2)
                    .attr("preserveAspectRatio", "xMidYMid slice")
                    .attr("clip-path", `url(#${uniqueId})`)
                    .attr("crossorigin", "anonymous"); 
            }
        });

        // Name
        group.append("text")
          .attr("x", 0)
          .attr("y", avatarCenterY + avatarRadius + 24)
          .attr("text-anchor", "middle")
          .attr("font-size", "13px")
          .attr("font-weight", "600")
          .attr("fill", isDarkMode ? "#f1f5f9" : "#1e293b")
          .style("text-transform", "capitalize")
          .text((d: any) => {
              const mem = isSpouse ? d.data.spouse : d.data;
              const name = formatName(mem?.firstName, mem?.lastName, language);
              return name.length > 18 ? name.substring(0, 16) + '...' : name;
          });

        // Dates
        group.append("text")
          .attr("x", 0)
          .attr("y", avatarCenterY + avatarRadius + 42)
          .attr("text-anchor", "middle")
          .attr("font-size", "10px")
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

    // Defs for Gradients
    const defs = svg.append("defs");
    
    const maleGradient = defs.append("linearGradient")
        .attr("id", "maleGradient")
        .attr("x1", "0%")
        .attr("y1", "0%")
        .attr("x2", "0%")
        .attr("y2", "100%");
    maleGradient.append("stop").attr("offset", "0%").attr("stop-color", "#ffffff");
    maleGradient.append("stop").attr("offset", "100%").attr("stop-color", "#eff6ff"); // light blue

    const femaleGradient = defs.append("linearGradient")
        .attr("id", "femaleGradient")
        .attr("x1", "0%")
        .attr("y1", "0%")
        .attr("x2", "0%")
        .attr("y2", "100%");
    femaleGradient.append("stop").attr("offset", "0%").attr("stop-color", "#ffffff");
    femaleGradient.append("stop").attr("offset", "100%").attr("stop-color", "#fdf2f8"); // light pink

    appendMemberCard(nodes, false);

    // Draw Spouse (if exists)
    nodes.each(function(d: any) {
        if (d.data.spouse) {
            const el = d3Any.select(this);
            
            // Draw connector line between spouses (dashed for visual distinction)
            el.append("line")
                .attr("x1", d.mainWidth / 2)
                .attr("y1", cardHeight / 2) 
                .attr("x2", d.mainWidth / 2 + spouseGap)
                .attr("y2", cardHeight / 2)
                .attr("stroke", isDarkMode ? "#475569" : "#cbd5e1")
                .attr("stroke-width", 1.5)
                .attr("stroke-dasharray", "4,2");

            // Heart icon or simple circle in the middle of spouse line
            el.append("circle")
                .attr("cx", d.mainWidth / 2 + spouseGap / 2)
                .attr("cy", cardHeight / 2)
                .attr("r", 3)
                .attr("fill", isDarkMode ? "#475569" : "#cbd5e1");

            appendMemberCard(el, true);
        }
    });

    const toggleBtn = nodes.append("g")
        .attr("class", "toggle-group")
        .attr("transform", `translate(0, ${cardHeight + 4})`)
        .style("cursor", "pointer")
        .style("opacity", (d: any) => (d.data.children || d.data._children || (d.data.children && d.data.children.length > 0)) ? 1 : 0)
        .on("mousedown", (event: any) => event.stopPropagation())
        .on("touchstart", (event: any) => event.stopPropagation())
        .on("click", (event: any, d: any) => {
            event.stopPropagation();
            toggleCollapse(d.data.id);
        });

    toggleBtn.append("circle")
        .attr("r", 9)
        .attr("fill", isDarkMode ? "#1e293b" : "#ffffff")
        .attr("stroke", isDarkMode ? "#475569" : "#94a3b8")
        .attr("stroke-width", 1.5)
        .attr("class", "toggle-btn shadow-sm");

    toggleBtn.append("text")
        .attr("dy", 3)
        .attr("text-anchor", "middle")
        .attr("font-size", "12px")
        .attr("font-weight", "bold")
        .attr("fill", isDarkMode ? "#94a3b8" : "#64748b")
        .attr("class", "toggle-btn pointer-events-none")
        .text((d: any) => collapsedIds.has(d.data.id) ? "+" : "-");

    // Only auto-center on initial load or empty state
    if (treeWidth > 0 && zoomTransform.k === 1 && zoomTransform.x === 0 && zoomTransform.y === 0) {
        const scale = Math.min(0.9, width / (treeWidth + 100));
        const centerX = (minX + maxX) / 2;
        const tX = width/2 - centerX * scale;
        const tY = 50; 
        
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

  // Zoom Controls
  const handleZoomIn = () => {
    if (svgRef.current && d3ZoomRef.current) {
        d3.select(svgRef.current).transition().duration(300).call(d3ZoomRef.current.scaleBy, 1.2);
    }
  };

  const handleZoomOut = () => {
    if (svgRef.current && d3ZoomRef.current) {
        d3.select(svgRef.current).transition().duration(300).call(d3ZoomRef.current.scaleBy, 0.8);
    }
  };

  const handleResetZoom = () => {
     if (svgRef.current && d3ZoomRef.current) {
        d3.select(svgRef.current).transition().duration(500).call(d3ZoomRef.current.transform, d3.zoomIdentity.translate(dimensions.width/2, 50).scale(1));
     }
  };

  return (
    <div ref={wrapperRef} className="w-full h-full bg-slate-50 dark:bg-slate-900 overflow-hidden relative border border-slate-200 dark:border-slate-800 rounded-xl shadow-inner transition-colors duration-200 group">
      <svg ref={svgRef} width="100%" height="100%" className="cursor-grab active:cursor-grabbing block"></svg>
      
      <TreeControls 
        onZoomIn={handleZoomIn}
        onZoomOut={handleZoomOut}
        onResetZoom={handleResetZoom}
      />
      
      <div className="absolute top-4 right-4 bg-white/80 dark:bg-slate-800/80 backdrop-blur px-3 py-1 rounded-full text-xs text-slate-500 dark:text-slate-400 shadow-sm border dark:border-slate-700 pointer-events-none select-none opacity-0 group-hover:opacity-100 transition-opacity">
        {t('tree.scrollZoom')}
      </div>
    </div>
  );
});

export default FamilyTree;