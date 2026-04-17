import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import { localforageStorage } from './storage';

// Global settings state type definition (using snake_case for field names)
interface SettingsState {
  api_key: string;
  base_url: string;
  model: string; // Previously default model, kept for ModelSelector primary chat model
  models: string; // Comma-separated list of models
  task_model: string; // Model used for tasks like title generation
  system_prompt: string;
  // Title generation settings
  auto_generate_title: boolean;
  // Image generation settings
  image_generation_model: string;
  // Speech-to-text settings
  stt_method: 'browser' | 'api';
  stt_base_url: string;
  stt_api_key: string;
  stt_model_name: string;
  // Theme settings
  theme: 'light' | 'dark' | 'system';
  // Language settings
  language: string;
  // Sidebar settings
  sidebar_collapsed: boolean;
  // Search settings
  search_service: 'tavily' | 'none';
  tavily_api_key: string;
  // Model parameters (JSON string)
  model_params: string;
  // Settings modal state
  is_settings_open: boolean;
  // Update settings method
  setSettings: (settings: Partial<Omit<SettingsState, 'setSettings' | 'resetSettings'>>) => void;
  // Reset settings method
  resetSettings: () => void;
}

const defaultModels = import.meta.env.DEFAULT_MODELS || '';
const firstModel = defaultModels.split(',')[0].trim();

const DEFAULT_SETTINGS: Omit<SettingsState, 'setSettings' | 'resetSettings'> = {
  api_key: '',
  base_url: import.meta.env.DEFAULT_BASE_URL || 'https://api.openai.com/v1',
  model: firstModel || import.meta.env.DEFAULT_MODEL_NAME || 'gpt-4o',
  models: defaultModels,
  task_model: import.meta.env.DEFAULT_TASK_MODEL || '', // Default empty, use primary model
  system_prompt: import.meta.env.DEFAULT_SYSTEM_PROMPT || '',
  auto_generate_title: true,
  image_generation_model: import.meta.env.DEFAULT_IMAGE_MODEL || 'dall-e-3',
  // STT default settings
  stt_method: 'browser',
  stt_base_url: import.meta.env.DEFAULT_BASE_URL || 'https://api.openai.com/v1',
  stt_api_key: '',
  stt_model_name: 'whisper-1',
  theme: 'system',
  language: 'zh', // Default language
  sidebar_collapsed: false, // Not collapsed by default
  search_service: 'none', // Default no search service
  tavily_api_key: '',
  model_params: '', // Default empty JSON object
  is_settings_open: false, // Not open by default
};

export const useSettingsStore = create<SettingsState>()(
  persist(
    (set) => ({
      ...DEFAULT_SETTINGS,
      
      setSettings: (newSettings) => set((state) => {
        const changes: Partial<SettingsState> = { ...newSettings };
        
        const finalModels = changes.models !== undefined ? changes.models : state.models;
        const currentModel = changes.model !== undefined ? changes.model : state.model;

        // If the model list is not empty and current model is not in it, automatically pick the first one
        if (finalModels && finalModels.trim()) {
          const modelList = finalModels.split(',').map(m => m.trim()).filter(Boolean);
          if (modelList.length > 0 && !modelList.includes(currentModel)) {
            changes.model = modelList[0];
          }
        }

        return { ...state, ...changes };
      }),
      resetSettings: () => set(DEFAULT_SETTINGS),
    }),
    {
      name: 'chat-ui-settings', // Local storage key name
      storage: createJSONStorage(() => localforageStorage), // Use localforage for persistence
    }
  )
);