export type PaperDataNode = {
  title: string;
  author: string;
  year: number;
  citations: number;
  topics: string[];
};

export type NodeData = import('d3').SimulationNodeDatum & {
  id: string;
  layer: 0 | 1 | 2;
  data: PaperDataNode;
};

export type LinkData = import('d3').SimulationLinkDatum<NodeData> & {
  source: string | NodeData;
  target: string | NodeData;
};
