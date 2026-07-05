import { type ReactNode, useState } from 'react';

import type { LinkData, NodeData } from '@/types/graph';

import { GraphContext } from './currentGraph';

type GraphProviderProps = {
  children: ReactNode;
};

export const CurrentGraphProvider = ({ children }: GraphProviderProps) => {
  const [nodes, setNodes] = useState<NodeData[]>([]);
  const [links, setLinks] = useState<LinkData[]>([]);

  return (
    <GraphContext.Provider value={{ nodes, links, setNodes, setLinks }}>
      {children}
    </GraphContext.Provider>
  );
};
