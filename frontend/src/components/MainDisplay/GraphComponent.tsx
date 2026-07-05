import * as d3 from 'd3';
import { useEffect, useRef } from 'react';

import { useGraph } from '@/contexts/currentGraph';
import type { LinkData, NodeData } from '@/types/graph';

const LAYER_STYLE: Record<
  NodeData['layer'],
  {
    fill: string;
    stroke: string;
    text: string;
    radius: number;
  }
> = {
  0: {
    fill: '#0F2854', // Dark Navy
    stroke: '#1C4D8D',
    text: '#BDE8F5',
    radius: 0, // Center
  },
  1: {
    fill: '#1C4D8D', // Mid Blue
    stroke: '#4988C4',
    text: '#FFFFFF',
    radius: 180, // Middle Ring
  },
  2: {
    fill: '#BDE8F5', // Icy Blue
    stroke: '#4988C4',
    text: '#0F2854',
    radius: 360, // Outer Ring
  },
};

type Props = {
  onSelectNode: (node: NodeData) => void;
};

const GraphComponent = ({ onSelectNode }: Props) => {
  const svgRef = useRef<SVGSVGElement>(null);
  const { nodes: rawNodes, links: rawLinks } = useGraph();
  const onSelectNodeRef = useRef(onSelectNode);
  useEffect(() => {
    onSelectNodeRef.current = onSelectNode;
  });

  useEffect(() => {
    // outer refs so cleanup can reach them regardless of RAF timing
    let sim: d3.Simulation<NodeData, undefined> | null = null;

    // defer so getBoundingClientRect returns real dimensions after layout
    const rafId = requestAnimationFrame(() => {
      const svg = d3.select(svgRef.current!);
      svg.selectAll('*').remove();

      const { width, height } = svgRef.current!.getBoundingClientRect();
      const cx = width / 2;
      const cy = height / 2;

      // ── Arrowhead marker ────────────────────────────────────────
      svg
        .append('defs')
        .append('marker')
        .attr('id', 'arrow')
        .attr('viewBox', '0 -5 10 10')
        .attr('refX', 10)
        .attr('refY', 0)
        .attr('markerWidth', 6)
        .attr('markerHeight', 6)
        .attr('orient', 'auto')
        .append('path')
        .attr('d', 'M0,-5L10,0L0,5')
        .attr('fill', '#a1a1aa');

      // ── Zoom ────────────────────────────────────────────────────
      const zoomLayer = svg.append('g');
      svg.call(
        d3
          .zoom<SVGSVGElement, unknown>()
          .scaleExtent([0.2, 4])
          .on('zoom', (event: d3.D3ZoomEvent<SVGSVGElement, unknown>) =>
            zoomLayer.attr('transform', event.transform.toString())
          )
      );

      // ── Scale ────────────────────────────────────────────────────
      const citationExtent = d3.extent(rawNodes, (d) => d.data.citations) as [number, number];
      const domainMin = citationExtent[0] ?? 0;
      const domainMax = citationExtent[1] ?? 0;
      const rScale =
        domainMin === domainMax ? () => 32 : d3.scaleSqrt().domain(citationExtent).range([26, 50]);

      // ── Initial positions — evenly distributed per ring ──────────
      const layerCount: Record<NodeData['layer'], number> = { 0: 0, 1: 0, 2: 0 };
      rawNodes.forEach((n) => layerCount[n.layer]++);
      const layerIdx: Record<NodeData['layer'], number> = { 0: 0, 1: 0, 2: 0 };

      const nodes: NodeData[] = rawNodes.map((n) => {
        const i = layerIdx[n.layer]++;
        const total = layerCount[n.layer];
        const angle = (2 * Math.PI * i) / total - Math.PI / 2;
        const r = LAYER_STYLE[n.layer].radius;
        return {
          ...n,
          x: n.layer === 0 ? cx : cx + r * Math.cos(angle),
          y: n.layer === 0 ? cy : cy + r * Math.sin(angle),
          fx: n.layer === 0 ? cx : undefined,
          fy: n.layer === 0 ? cy : undefined,
        };
      });
      const links: LinkData[] = rawLinks.map((l) => ({ ...l }));

      // ── Simulation ───────────────────────────────────────────────
      sim = d3
        .forceSimulation(nodes)
        .force(
          'link',
          d3
            .forceLink<NodeData, LinkData>(links)
            .id((d) => d.id)
            .distance(160)
            .strength(0.9)
        )
        .force('charge', d3.forceManyBody().strength(-500))
        .force(
          'radial',
          d3.forceRadial<NodeData>((d) => LAYER_STYLE[d.layer].radius, cx, cy).strength(1.8)
        )
        .force(
          'collision',
          d3.forceCollide<NodeData>((d) => rScale(d.data.citations) + 20)
        );

      // capture for closures below
      const simulation = sim;

      // ── Edges ────────────────────────────────────────────────────
      const linkPath = zoomLayer
        .append('g')
        .selectAll<SVGPathElement, LinkData>('path')
        .data(links)
        .join('path')
        .attr('fill', 'none')
        .attr('stroke', '#d4d4d8')
        .attr('stroke-width', 1)
        .attr('marker-end', 'url(#arrow)');

      // ── Nodes ────────────────────────────────────────────────────
      const node = zoomLayer
        .append('g')
        .selectAll<SVGGElement, NodeData>('g')
        .data(nodes)
        .join('g')
        .attr('cursor', 'pointer')
        .on('click', (_event, d) => {
          if (d.layer === 0) return;
          onSelectNodeRef.current(d);
        })
        .call(
          d3
            .drag<SVGGElement, NodeData>()
            .on('start', () => {
              /* fix position only when drag actually moves */
            })
            .on('drag', (event: d3.D3DragEvent<SVGGElement, NodeData, NodeData>, d) => {
              if (!event.active) simulation.alphaTarget(0.3).restart();
              d.fx = event.x;
              d.fy = event.y;
            })
            .on('end', (event: d3.D3DragEvent<SVGGElement, NodeData, NodeData>, d) => {
              if (!event.active) simulation.alphaTarget(0);
              if (d.layer !== 0) {
                d.fx = null;
                d.fy = null;
              }
            })
        );

      node
        .append('circle')
        .attr('r', (d) => rScale(d.data.citations))
        .attr('fill', (d) => LAYER_STYLE[d.layer].fill) // Applied here
        .attr('stroke', (d) => LAYER_STYLE[d.layer].stroke) // Applied here
        .attr('stroke-width', 2);

      node
        .append('text')
        .text((d) => (d.data.author ? d.data.author.split(' ')[0] : 'Unknown'))
        .attr('text-anchor', 'middle')
        .attr('dy', '-0.25em')
        .attr('fill', (d) => LAYER_STYLE[d.layer].text) // Color-matched text
        .attr('font-size', 11)
        .attr('font-weight', '700')
        .attr('pointer-events', 'none');

      node
        .append('text')
        .text((d) => (d.data.year ? String(d.data.year) : '-'))
        .attr('text-anchor', 'middle')
        .attr('dy', '1em')
        .attr('fill', (d) => LAYER_STYLE[d.layer].stroke) // Uses stroke color for subtle contrast
        .attr('font-size', 10)
        .attr('pointer-events', 'none');

      // ── Tick ─────────────────────────────────────────────────────
      simulation.on('tick', () => {
        linkPath.attr('d', (d) => {
          const src = d.source as NodeData;
          const tgt = d.target as NodeData;
          const dx = tgt.x! - src.x!;
          const dy = tgt.y! - src.y!;
          const dist = Math.sqrt(dx * dx + dy * dy) || 1;
          const x1 = src.x! + (dx / dist) * (rScale(src.data.citations) + 2);
          const y1 = src.y! + (dy / dist) * (rScale(src.data.citations) + 2);
          const x2 = tgt.x! - (dx / dist) * (rScale(tgt.data.citations) + 12);
          const y2 = tgt.y! - (dy / dist) * (rScale(tgt.data.citations) + 12);
          return `M${x1},${y1}L${x2},${y2}`;
        });

        node.attr('transform', (d) => `translate(${d.x},${d.y})`);
      });
    }); // end requestAnimationFrame

    return () => {
      cancelAnimationFrame(rafId);
      sim?.stop();
    };
  }, [rawNodes, rawLinks]);

  return (
    <div className="w-full h-full relative">
      <svg ref={svgRef} className="w-full h-full" />
    </div>
  );
};

export default GraphComponent;
