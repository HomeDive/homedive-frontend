'use client';

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from 'react';

type SearchLoadingContextValue = {
  isOverlayActive: boolean;
  setOverlayActive: (active: boolean) => void;
};

const SearchLoadingContext = createContext<SearchLoadingContextValue | null>(
  null,
);

export function SearchLoadingProvider({ children }: { children: ReactNode }) {
  const [isOverlayActive, setOverlayActiveState] = useState(false);
  const setOverlayActive = useCallback((active: boolean) => {
    setOverlayActiveState(active);
  }, []);

  const value = useMemo(
    () => ({ isOverlayActive, setOverlayActive }),
    [isOverlayActive, setOverlayActive],
  );

  return (
    <SearchLoadingContext.Provider value={value}>
      {children}
    </SearchLoadingContext.Provider>
  );
}

export function useSearchLoadingOverlayOptional() {
  return useContext(SearchLoadingContext);
}

export function useSearchLoadingOverlay() {
  const ctx = useContext(SearchLoadingContext);
  if (!ctx) {
    throw new Error(
      'useSearchLoadingOverlay must be used within SearchLoadingProvider',
    );
  }
  return ctx;
}
