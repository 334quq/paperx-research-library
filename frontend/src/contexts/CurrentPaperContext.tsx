import { type ReactNode, useState } from 'react';

import type { PaperType } from '@/types/paper';

import { CurrentPaperContext } from './currentPaper';

type CurrentPaperProviderProps = {
  children: ReactNode;
};

export const CurrentPaperProvider = ({ children }: CurrentPaperProviderProps) => {
  const [currentPaper, setCurrentPaper] = useState<PaperType | null>(null);

  const clearCurrentPaper = () => {
    setCurrentPaper(null);
  };

  return (
    <CurrentPaperContext.Provider value={{ currentPaper, setCurrentPaper, clearCurrentPaper }}>
      {children}
    </CurrentPaperContext.Provider>
  );
};
