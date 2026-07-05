import { useState } from 'react';

import LeftSidebar from '@/components/LeftSideBar';
import MainDisplay from '@/components/MainDisplay';
import RightSidebar from '@/components/RightSideBar';
import TopBar from '@/components/TopBar';
import { CurrentGraphProvider } from '@/contexts/currentGraphContext';
import { CurrentPaperProvider } from '@/contexts/CurrentPaperContext';
import type { NodeData } from '@/types/graph';

type Selection = { kind: 'paper'; id: string } | { kind: 'node'; data: NodeData } | null;

function App() {
  const [selection, setSelection] = useState<Selection>(null);

  return (
    <CurrentPaperProvider>
      <CurrentGraphProvider>
        <div className="flex flex-col h-screen w-full overflow-hidden bg-[#f4efea]">
          <TopBar />
          <div className="flex flex-1 overflow-hidden">
            <LeftSidebar
              selectedPaperId={selection?.kind === 'paper' ? selection.id : null}
              onSelectPaper={(id) => setSelection(id ? { kind: 'paper', id } : null)}
            />
            <MainDisplay onSelectNode={(node) => setSelection({ kind: 'node', data: node })} />
            <RightSidebar selection={selection} />
          </div>
        </div>
      </CurrentGraphProvider>
    </CurrentPaperProvider>
  );
}

export default App;
