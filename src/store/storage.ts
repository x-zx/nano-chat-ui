import localforage from 'localforage';
import type { StateStorage } from 'zustand/middleware';

// Initialize localforage configuration
localforage.config({
  name: 'chat-ui-db',
  storeName: 'chat-ui-store', // Database store name
  description: 'Local storage for AI Chat Web UI'
});

// Wrap localforage to comply with zustand's StateStorage interface
export const localforageStorage: StateStorage = {
  getItem: async (name: string): Promise<string | null> => {
    return (await localforage.getItem<string>(name)) || null;
  },
  setItem: async (name: string, value: string): Promise<void> => {
    await localforage.setItem(name, value);
  },
  removeItem: async (name: string): Promise<void> => {
    await localforage.removeItem(name);
  },
};