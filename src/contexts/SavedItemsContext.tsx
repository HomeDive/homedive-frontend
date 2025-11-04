"use client";

import React, { createContext, useContext, useState, useEffect } from "react";

export interface SavedResult {
  constituencyName: string;
  constituency_code: string;
  displayName: string;
}

interface SavedItemsContextType {
  savedItems: Map<string, SavedResult>;
  saveItem: (result: SavedResult) => void;
  unsaveItem: (id: string) => void;
  toggleSaved: (result: SavedResult) => void;
  isSaved: (id: string) => boolean;
  getSavedResults: () => SavedResult[];
}

const SavedItemsContext = createContext<SavedItemsContextType | undefined>(
  undefined
);

const STORAGE_KEY = "homedive-saved-items";

export function SavedItemsProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const [savedItems, setSavedItems] = useState<Map<string, SavedResult>>(
    new Map()
  );
  const [isInitialized, setIsInitialized] = useState(false);

  // Load from localStorage on mount
  useEffect(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored) {
        const parsed = JSON.parse(stored) as SavedResult[];
        const map = new Map<string, SavedResult>();
        parsed.forEach((item) => {
          map.set(item.constituencyName, item);
        });
        setSavedItems(map);
      }
    } catch (error) {
      console.error("Failed to load saved items from localStorage:", error);
    } finally {
      setIsInitialized(true);
    }
  }, []);

  // Save to localStorage whenever savedItems changes (but not during initial load)
  useEffect(() => {
    if (!isInitialized) return;
    try {
      const array = Array.from(savedItems.values());
      localStorage.setItem(STORAGE_KEY, JSON.stringify(array));
    } catch (error) {
      console.error("Failed to save items to localStorage:", error);
    }
  }, [savedItems, isInitialized]);

  const saveItem = (result: SavedResult) => {
    setSavedItems((prev) => {
      const newMap = new Map(prev);
      newMap.set(result.constituencyName, result);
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
      const wasSaved = newMap.has(result.constituencyName);
      
      if (wasSaved) {
        newMap.delete(result.constituencyName);
      } else {
        newMap.set(result.constituencyName, result);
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
      }}
    >
      {children}
    </SavedItemsContext.Provider>
  );
}

export function useSavedItems() {
  const context = useContext(SavedItemsContext);
  if (context === undefined) {
    throw new Error("useSavedItems must be used within a SavedItemsProvider");
  }
  return context;
}
