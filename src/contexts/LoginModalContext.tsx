'use client';

import {
  createContext,
  useContext,
  useState,
  useCallback,
  useMemo,
} from 'react';

export type OpenLoginOptions = {
  showSearchLimitNotif?: boolean;
};

interface LoginModalContextType {
  isLoginOpen: boolean;
  canClose: boolean;
  searchLimitNotifVisible: boolean;
  openLogin: (canClose?: boolean, options?: OpenLoginOptions) => void;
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
  const [searchLimitNotifVisible, setSearchLimitNotifVisible] = useState(false);

  const openLogin = useCallback(
    (allowClose: boolean = true, options?: OpenLoginOptions) => {
      setCanClose(allowClose);
      setSearchLimitNotifVisible(options?.showSearchLimitNotif === true);
      setIsLoginOpen(true);
    },
    [],
  );
  const closeLogin = useCallback(() => {
    if (canClose) {
      setIsLoginOpen(false);
      setSearchLimitNotifVisible(false);
    }
  }, [canClose]);
  const forceClose = useCallback(() => {
    setIsLoginOpen(false);
    setSearchLimitNotifVisible(false);
  }, []);

  const value = useMemo(
    () => ({
      isLoginOpen,
      canClose,
      searchLimitNotifVisible,
      openLogin,
      closeLogin,
      forceClose,
    }),
    [
      isLoginOpen,
      canClose,
      searchLimitNotifVisible,
      openLogin,
      closeLogin,
      forceClose,
    ],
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
