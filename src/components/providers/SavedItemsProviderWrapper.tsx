'use client';

import { SavedItemsProvider } from '../../contexts/SavedItemsContext';

export function SavedItemsProviderWrapper({
  children,
}: {
  children: React.ReactNode;
}) {
  return <SavedItemsProvider>{children}</SavedItemsProvider>;
}
