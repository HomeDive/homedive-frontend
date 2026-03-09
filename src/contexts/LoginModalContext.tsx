'use client';

import {
  createContext,
  useContext,
  useState,
  useCallback,
  useMemo,
} from 'react';

interface LoginModalContextType {
  isLoginOpen: boolean;
  canClose: boolean;
  openLogin: (canClose?: boolean) => void;
  closeLogin: () => void;
  forceClose: () => void;
}

const LoginModalContext = createContext<LoginModalContextType | undefined>(
  undefined,
);

export function LoginModalProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const [isLoginOpen, setIsLoginOpen] = useState(false);
  const [canClose, setCanClose] = useState(true);

  const openLogin = useCallback((allowClose: boolean = true) => {
    setCanClose(allowClose);
    setIsLoginOpen(true);
  }, []);
  const closeLogin = useCallback(() => {
    if (canClose) {
      setIsLoginOpen(false);
    }
  }, [canClose]);
  const forceClose = useCallback(() => {
    setIsLoginOpen(false);
  }, []);

  const value = useMemo(
    () => ({ isLoginOpen, canClose, openLogin, closeLogin, forceClose }),
    [isLoginOpen, canClose, openLogin, closeLogin, forceClose],
  );

  return (
    <LoginModalContext.Provider value={value}>
      {children}
    </LoginModalContext.Provider>
  );
}

export function useLoginModal() {
  const context = useContext(LoginModalContext);
  if (context === undefined) {
    throw new Error('useLoginModal must be used within a LoginModalProvider');
  }
  return context;
}
