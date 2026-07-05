import { createContext, useContext } from 'react';

import type { LinkData, NodeData } from '@/types/graph';

type GraphContextValue = {
  nodes: NodeData[];
  links: LinkData[];
  setNodes: (nodes: NodeData[]) => void;
  setLinks: (links: LinkData[]) => void;
};

export const GraphContext = createContext<GraphContextValue | undefined>(undefined);

export const useGraph = () => {
  const context = useContext(GraphContext);

  if (!context) {
    throw new Error('useGraph must be used within a GraphProvider');
  }

  return context;
};
