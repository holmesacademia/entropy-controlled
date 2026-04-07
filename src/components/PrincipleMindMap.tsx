import React, { useEffect, useRef } from 'react';
import * as d3 from 'd3';
import { FRAMEWORK_DATABASE, PRINCIPLE_GROUPS } from '../../constants';
import { Principle, SelectedPrinciple } from '../types';

interface PrincipleMindMapProps {
  selectedPrinciples: SelectedPrinciple[];
  onSelectPrinciple: (principle: Principle, category: string) => void;
  isPrincipleSelected: (principleName: string) => boolean;
  selectedDrivers: string[];
  onSelectDriver: (driverName: string) => void;
  onSelectCategory: (categoryName: string) => void;
  onSelectGroup: (groupName: string) => void;
  isAnyPrincipleSelectedInCategory: (categoryName: string) => boolean;
  isAnyPrincipleSelectedInGroup: (groupName: string) => boolean;
  frameworkData: any[];
}

const PrincipleMindMap: React.FC<PrincipleMindMapProps> = ({ 
  selectedPrinciples, 
  onSelectPrinciple, 
  isPrincipleSelected, 
  selectedDrivers, 
  onSelectDriver, 
  onSelectCategory, 
  onSelectGroup, 
  isAnyPrincipleSelectedInCategory, 
  isAnyPrincipleSelectedInGroup,
  frameworkData
}) => {
  const svgRef = useRef<SVGSVGElement>(null);

  useEffect(() => {
    if (!svgRef.current) return;

    const width = svgRef.current.parentElement?.clientWidth || 1000;
    const height = svgRef.current.parentElement?.clientHeight || 800;

    const svg = d3.select(svgRef.current)
      .attr('width', width)
      .attr('height', height)
      .attr('viewBox', [-width / 2, -height / 2, width, height]);

    svg.selectAll('*').remove(); // Clear previous render

    const g = svg.append('g');

    // --- Data Transformation ---
    const root = { name: 'Principles', children: [] as any[] };

    if (!PRINCIPLE_GROUPS || !frameworkData) {
        console.error('Missing PRINCIPLE_GROUPS or frameworkData');
        return;
    }

    PRINCIPLE_GROUPS.forEach(group => {
      const groupNode = { name: group.name, children: [] as any[] };
      group.categories.forEach(categoryName => {
        const categoryData = frameworkData.find(c => c.category === categoryName);
        if (categoryData) {
          const categoryNode = { name: categoryName, children: [] as any[] };
          categoryData.principles.forEach(principle => {
            const principleNode = { name: principle.name, category: categoryName, definition: (principle as any).definition || '', mandates: principle.mandates, children: [] as any[] };
            if (principle.mandates && Array.isArray(principle.mandates)) {
              principle.mandates.forEach(driver => {
                principleNode.children.push({ name: driver, type: 'driver', principle: principle });
              });
            }
            categoryNode.children.push(principleNode);
          });
          groupNode.children.push(categoryNode);
        }
      });
      root.children.push(groupNode);
    });

    const rootNode = d3.hierarchy(root);
    if (!rootNode) return;
    const nodes = rootNode.descendants();
    const links = rootNode.links();

    // --- D3 Force Simulation ---
    // --- D3 Tree Layout ---
    const nodeWidth = 250; // Increased horizontal spacing
    const nodeHeight = 100;
    const treeLayout = d3.tree().nodeSize([nodeHeight, nodeWidth]);
    treeLayout(rootNode);

    // --- SVG Rendering ---
    const linkGenerator = d3.linkHorizontal()
      .x((d: any) => d.y)
      .y((d: any) => d.x);

    const link = g.append('g')
      .attr('fill', 'none')
      .attr('stroke', '#9ca3af')
      .attr('stroke-opacity', 0.4)
      .selectAll('path')
      .data(rootNode.links())
      .join('path')
      .attr('d', linkGenerator as any);

    const node = g.append('g')
      .selectAll('g')
      .data(rootNode.descendants())
      .join('g')
      .attr('transform', (d: any) => `translate(${d.y},${d.x})`);

    const nodePadding = 15;

    const text = node.append('text')
        .text((d: any) => d.data?.name || '')
        .attr('font-family', 'Inter, sans-serif')
        .attr('font-size', '11px')
        .attr('font-weight', (d: any) => d.depth <= 1 ? '700' : '500')
        .attr('text-anchor', 'start')
        .attr('alignment-baseline', 'middle')
        .attr('fill', (d: any) => {
            if (d.depth === 1 && isAnyPrincipleSelectedInGroup(d.data.name)) return 'white';
            if (d.depth === 3 && isPrincipleSelected(d.data.name)) return 'white';
            return '#374151';
        })
        .style('pointer-events', 'none');

    node.each(function(d: any) {
        const textEl = d3.select(this).select('text');
        const textNode = textEl.node() as SVGTextElement;
        if (!textNode) return;
        
        const bbox = textNode.getBBox();
        const boxWidth = bbox.width + 2 * nodePadding;
        const boxHeight = bbox.height + 2 * nodePadding;

        // Position the text for left alignment within a centered box
        if (d.depth > 0) {
            textEl.attr('x', -(boxWidth / 2) + nodePadding);
        } else {
            // Center root node text
            textEl.attr('text-anchor', 'middle');
        }

        d3.select(this).insert('rect', 'text')
            .attr('x', -(boxWidth / 2))
            .attr('y', -(boxHeight / 2))
            .attr('width', boxWidth)
            .attr('height', boxHeight)
            .attr('rx', 6)
            .attr('ry', 6)
            .attr('fill', (d: any) => {
                if (d.depth === 0) return 'transparent';
                if (d.depth === 1) return isAnyPrincipleSelectedInGroup(d.data.name) ? '#f36b24' : '#F3F4F6'; // Group
                if (d.depth === 2) return isAnyPrincipleSelectedInCategory(d.data.name) ? '#ffedd5' : '#FFFFFF'; // Category
                if (d.depth === 3) { // Principle
                    return isPrincipleSelected(d.data?.name) ? '#f36b24' : '#FFFFFF';
                }
                if (d.depth === 4) { // Driver
                    return selectedDrivers.includes(d.data.name) ? '#f36b24' : '#F9FAFB';
                }
                return '#FFFFFF';
            })
            .attr('stroke', (d: any) => {
                if (d.depth === 0) return 'none';
                if (d.depth === 3 && isPrincipleSelected(d.data?.name)) return '#f36b24';
                return '#E5E7EB';
            })
            .attr('stroke-width', 1);
    });

    node.on('click', (event, d: any) => {
        if (d.depth === 3) { // Click on Principle node
            const principleData = d.data;
            if (!principleData) return;
            const principle: Principle = {
                name: principleData.name,
                definition: principleData.definition,
                mandates: principleData.mandates || []
            };
            onSelectPrinciple(principle, principleData.category);
        } else if (d.depth === 4) { // Click on Driver node
            onSelectDriver(d.data.name);
        } else if (d.depth === 2) { // Click on Category node
            onSelectCategory(d.data.name);
        } else if (d.depth === 1) { // Click on Group node
            onSelectGroup(d.data.name);
        }
    }).style('cursor', (d: any) => d.depth >= 1 && d.depth <= 4 ? 'pointer' : 'default');

    // --- Interaction ---
    const zoom = d3.zoom().on('zoom', (event) => {
      g.attr('transform', event.transform);
    });

    svg.call(zoom as any);

    // Center the content
    const gNode = g.node();
    if (!gNode) return;
    const bounds = gNode.getBBox();
    const fullWidth = bounds.width;
    const fullHeight = bounds.height;
    
    if (fullWidth > 0 && fullHeight > 0) {
        const midX = bounds.x + fullWidth / 2;
        const midY = bounds.y + fullHeight / 2;
        const scale = Math.min(width / fullWidth, height / fullHeight) * 0.9;

        svg.call(zoom.transform as any, d3.zoomIdentity
            .translate(width / 2 - midX * scale, height / 2 - midY * scale)
            .scale(scale));
    }

  }, [selectedPrinciples, onSelectPrinciple, isPrincipleSelected, selectedDrivers, onSelectDriver, onSelectCategory, onSelectGroup, isAnyPrincipleSelectedInCategory, isAnyPrincipleSelectedInGroup, frameworkData]); // Re-run effect when selection changes

  return <svg ref={svgRef}></svg>;
};

export default PrincipleMindMap;
