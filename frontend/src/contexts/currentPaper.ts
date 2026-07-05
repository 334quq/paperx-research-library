import { createContext, useContext } from 'react';

import type { PaperType } from '@/types/paper';

type CurrentPaperContextValue = {
  currentPaper: PaperType | null;
  setCurrentPaper: (paper: PaperType | null) => void;
  clearCurrentPaper: () => void;
};

export const CurrentPaperContext = createContext<CurrentPaperContextValue | undefined>(undefined);

export const useCurrentPaper = () => {
  const context = useContext(CurrentPaperContext);

  if (!context) {
    throw new Error('useCurrentPaper must be used within a CurrentPaperProvider');
  }

  return context;
};
