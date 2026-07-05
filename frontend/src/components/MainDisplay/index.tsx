import { useGraph } from '@/contexts/currentGraph';
import type { NodeData } from '@/types/graph';

import GraphComponent from './GraphComponent';
import LandingScreen from './LandingScreen';

type Props = {
  onSelectNode: (node: NodeData) => void;
};

const MainDisplay = ({ onSelectNode }: Props) => {
  const { nodes } = useGraph();

  return (
    <div className="flex-1 flex overflow-hidden">
      {nodes.length > 0 ? <GraphComponent onSelectNode={onSelectNode} /> : <LandingScreen />}
    </div>
  );
};

export default MainDisplay;
