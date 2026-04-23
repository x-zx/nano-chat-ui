import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import { localforageStorage } from './storage';
import { v4 as uuidv4 } from 'uuid';

// Message structure definition
export interface Message {
  message_id: string;
  role: 'user' | 'assistant' | 'system';
  message_content: string;
  reasoning_content?: string;
  images?: string[]; // Supports multiple Base64 format image attachments
  attachments?: {
    id: string;
    name: string;    type: string;
    content: string; // Text content or Base64 fallback
    is_text: boolean; // Whether successfully converted to text
  }[];
  usage?: {
    prompt_tokens: number;
    completion_tokens: number;
    total_tokens: number;
    cost?: number;
  };
  model?: string;
  created_at: number; // Timestamp
}

// Session structure definition
export interface Session {
  session_id: string;
  title: string;
  messages: Message[];
  created_at: number;
  updated_at: number;
  is_pinned: boolean; // Whether pinned to top
}

// Chat state storage definition
interface ChatState {
  sessions: Session[];
  active_session_id: string | null;
  // Session management operations
  createSession: () => string;
  setActiveSession: (id: string) => void;
  deleteSession: (id: string) => void;
  updateSessionTitle: (id: string, title: string) => void;
  togglePinSession: (id: string) => void;
  clearAllSessions: () => void;
  // Message operations
  addMessage: (sessionId: string, message: Omit<Message, 'message_id' | 'created_at'>) => string;
  updateMessage: (sessionId: string, messageId: string, content: string, metadata?: Partial<Message>) => void;
  clearMessages: (sessionId: string) => void;
  // Generation state
  isLoading: boolean;
  setIsLoading: (loading: boolean) => void;
  abortController: AbortController | null;
  setAbortController: (controller: AbortController | null) => void;
  stopGeneration: () => void;
}

export const useChatStore = create<ChatState>()(
  persist(
    (set, get) => ({
      sessions: [],
      active_session_id: null,
      isLoading: false,
      abortController: null,

      setIsLoading: (loading) => set({ isLoading: loading }),
      setAbortController: (controller) => set({ abortController: controller }),
      stopGeneration: () => {
        const { abortController } = get();
        if (abortController) {
          abortController.abort();
          set({ abortController: null, isLoading: false });
        }
      },

      // Create new session
      createSession: () => {
        const newSession: Session = {
          session_id: uuidv4(),
          title: 'New Chat',
          messages: [],
          created_at: Date.now(),
          updated_at: Date.now(),
          is_pinned: false,
        };
        set((state) => ({
          sessions: [newSession, ...state.sessions],
          active_session_id: newSession.session_id,
        }));
        return newSession.session_id;
      },

      // Set current active session
      setActiveSession: (id) => set({ active_session_id: id }),

      // Delete session
      deleteSession: (id) => set((state) => {
        const remainingSessions = state.sessions.filter(s => s.session_id !== id);
        return {
          sessions: remainingSessions,
          // If the active session is deleted, automatically switch to the next one or set to null
          active_session_id: state.active_session_id === id 
            ? (remainingSessions.length > 0 ? remainingSessions[0].session_id : null) 
            : state.active_session_id
        };
      }),

      // Update session title
      updateSessionTitle: (id, title) => set((state) => ({
        sessions: state.sessions.map(s => 
          s.session_id === id ? { ...s, title, updated_at: Date.now() } : s
        )
      })),

      // Toggle pinned status
      togglePinSession: (id) => set((state) => {
        const session = state.sessions.find(s => s.session_id === id);
        if (!session) return state;
        
        const updatedSessions = state.sessions.map(s => 
          s.session_id === id ? { ...s, is_pinned: !s.is_pinned } : s
        );

        // Sort: pinned first, then by updated_at
        return {
          sessions: updatedSessions.sort((a, b) => {
            if (a.is_pinned !== b.is_pinned) return a.is_pinned ? -1 : 1;
            return b.updated_at - a.updated_at;
          })
        };
      }),

      // Clear all sessions
      clearAllSessions: () => set({ sessions: [], active_session_id: null }),

      // Add message
      addMessage: (sessionId, message) => {
        const messageId = uuidv4();
        set((state) => ({
          sessions: state.sessions.map(s => 
            s.session_id === sessionId 
              ? { 
                  ...s, 
                  messages: [...s.messages, { ...message, message_id: messageId, created_at: Date.now() }],
                  updated_at: Date.now()
                } 
              : s
          )
        }));
        return messageId;
      },

      // Update message
      updateMessage: (sessionId, messageId, content, metadata) => set((state) => {
        const sessionIndex = state.sessions.findIndex((session) => session.session_id === sessionId);
        if (sessionIndex === -1) {
          return state;
        }

        const session = state.sessions[sessionIndex];
        const messageIndex = session.messages.findIndex((message) => message.message_id === messageId);
        if (messageIndex === -1) {
          return state;
        }

        const currentMessage = session.messages[messageIndex];
        const nextMessage = { ...currentMessage, message_content: content, ...metadata };

        if (
          currentMessage.message_content === nextMessage.message_content &&
          currentMessage.reasoning_content === nextMessage.reasoning_content &&
          currentMessage.images === nextMessage.images &&
          currentMessage.attachments === nextMessage.attachments &&
          currentMessage.usage === nextMessage.usage &&
          currentMessage.model === nextMessage.model
        ) {
          return state;
        }

        const nextMessages = [...session.messages];
        nextMessages[messageIndex] = nextMessage;

        const nextSessions = [...state.sessions];
        nextSessions[sessionIndex] = {
          ...session,
          messages: nextMessages,
          updated_at: Date.now(),
        };

        return { sessions: nextSessions };
      }),

      // Clear all messages in a session
      clearMessages: (sessionId) => set((state) => ({
        sessions: state.sessions.map(s => 
          s.session_id === sessionId ? { ...s, messages: [], updated_at: Date.now() } : s
        )
      })),
    }),
    {
      name: 'chat-ui-sessions', // Storage key name in IndexedDB
      storage: createJSONStorage(() => localforageStorage),
      partialize: (state) => ({
        sessions: state.sessions,
        active_session_id: state.active_session_id,
      }),
      onRehydrateStorage: () => (state) => {
        if (state) {
          // Clean up empty generating messages when rehydrating
          state.sessions.forEach(session => {
            session.messages.forEach(m => {
              if (m.role === 'assistant' && !m.message_content && !m.reasoning_content && (!m.images || m.images.length === 0)) {
                m.message_content = "**Error:** Request interrupted";
              }
            });
          });
        }
      }
    }
  )
);
