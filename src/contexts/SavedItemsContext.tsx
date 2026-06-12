'use client';

import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
} from 'react';
import { useAuth } from './AuthContext';
import { apiFetch } from '../lib/api';
import { logger } from '../lib/logger';

export interface SavedResult {
  constituencyName: string;
  constituency_code: string;
  displayName: string;
}

export const getSavedItemId = ({
  constituencyName,
  constituency_code,
}: Pick<SavedResult, 'constituencyName' | 'constituency_code'>): string => {
  return constituency_code || constituencyName;
};

interface SavedItemsContextType {
  savedItems: Map<string, SavedResult>;
  saveItem: (result: SavedResult) => void;
  unsaveItem: (id: string) => void;
  toggleSaved: (result: SavedResult) => void;
  isSaved: (id: string) => boolean;
  getSavedResults: () => SavedResult[];
  isLoading: boolean;
  refreshSavedItems: () => Promise<void>;
}

const SavedItemsContext = createContext<SavedItemsContextType | undefined>(
  undefined,
);

// Helper to format constituency name (matches utils.ts)
const formatConstituencyName = (name: string): string => {
  return name.replace(/\s+and\s+/g, ' & ');
};

// Map API response to SavedResult format
const mapApiResponseToSavedResult = (item: any): SavedResult => {
  const constituencyName = item.constituency_name || item.name || '';
  return {
    constituencyName,
    constituency_code: item.constituency_code || '',
    displayName: formatConstituencyName(constituencyName),
  };
};

export function SavedItemsProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const [savedItems, setSavedItems] = useState<Map<string, SavedResult>>(
    new Map(),
  );
  const [isLoading, setIsLoading] = useState(false);
  const { user, loading: authLoading } = useAuth();

  const refreshSavedItems = useCallback(async () => {
    if (!user || authLoading) {
      setSavedItems(new Map());
      return;
    }

    setIsLoading(true);
    try {
      const res = await apiFetch('/api/user/likes', {
        method: 'GET',
      });

      if (res.status === 200) {
        const data = await res.json();
        const userLikes = data.userLikes || [];
        const fetchedMap = new Map<string, SavedResult>();
        userLikes.forEach((item: any) => {
          const savedResult = mapApiResponseToSavedResult(item);
          fetchedMap.set(getSavedItemId(savedResult), savedResult);
        });
        setSavedItems((prev) => {
          // Preserve current UI ordering when refreshing from API data.
          const orderedIds = Array.from(prev.keys()).filter((id) =>
            fetchedMap.has(id),
          );

          // Append any items unknown to the current UI order.
          fetchedMap.forEach((_value, id) => {
            if (!orderedIds.includes(id)) {
              orderedIds.push(id);
            }
          });

          const nextMap = new Map<string, SavedResult>();
          orderedIds.forEach((id) => {
            const item = fetchedMap.get(id);
            if (item) {
              nextMap.set(id, item);
            }
          });
          return nextMap;
        });
      } else if (res.status === 401) {
        // User not authenticated, clear saved items
        setSavedItems(new Map());
      } else {
        logger.warn('Failed to fetch saved items', { status: res.status });
      }
    } catch (error) {
      logger.error('Failed to fetch saved items', error);
    } finally {
      setIsLoading(false);
    }
  }, [user, authLoading]);

  // Fetch saved items when user logs in or changes
  useEffect(() => {
    if (!authLoading) {
      refreshSavedItems();
    }
  }, [user, authLoading, refreshSavedItems]);

  const saveItem = (result: SavedResult) => {
    setSavedItems((prev) => {
      const savedId = getSavedItemId(result);
      const newMap = new Map<string, SavedResult>();
      // Newly saved items should appear first (top-left in the grid).
      newMap.set(savedId, result);
      prev.forEach((value, key) => {
        if (key !== savedId) {
          newMap.set(key, value);
        }
      });
      return newMap;
    });
  };

  const unsaveItem = (id: string) => {
    setSavedItems((prev) => {
      const newMap = new Map(prev);
      newMap.delete(id);
      return newMap;
    });
  };

  const toggleSaved = (result: SavedResult) => {
    setSavedItems((prev) => {
      const newMap = new Map(prev);
      const savedItemId = getSavedItemId(result);
      const wasSaved = newMap.has(savedItemId);

      if (wasSaved) {
        newMap.delete(savedItemId);
      } else {
        newMap.set(savedItemId, result);
      }
      return newMap;
    });
  };

  const isSaved = (id: string) => {
    return savedItems.has(id);
  };

  const getSavedResults = () => {
    return Array.from(savedItems.values());
  };

  return (
    <SavedItemsContext.Provider
      value={{
        savedItems,
        saveItem,
        unsaveItem,
        toggleSaved,
        isSaved,
        getSavedResults,
        isLoading,
        refreshSavedItems,
      }}
    >
      {children}
    </SavedItemsContext.Provider>
  );
}

export function useSavedItems() {
  const context = useContext(SavedItemsContext);
  if (context === undefined) {
    throw new Error('useSavedItems must be used within a SavedItemsProvider');
  }
  return context;
}
