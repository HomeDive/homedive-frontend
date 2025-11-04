"use client";

import React, { createContext, useContext, useState, useEffect } from "react";

export interface SavedResult {
  constituencyName: string;
  constituency_code: string;
  displayName: string;
}

interface SavedItemsContextType {
  savedItems: Map<string, SavedResult>;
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
    }
  }, []);

  // Save to localStorage whenever savedItems changes
  useEffect(() => {
    try {
      const array = Array.from(savedItems.values());
      localStorage.setItem(STORAGE_KEY, JSON.stringify(array));
    } catch (error) {
      console.error("Failed to save items to localStorage:", error);
    }
  }, [savedItems]);

  const toggleSaved = (result: SavedResult) => {
    setSavedItems((prev) => {
      const newMap = new Map(prev);
      if (newMap.has(result.constituencyName)) {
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
      value={{ savedItems, toggleSaved, isSaved, getSavedResults }}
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
