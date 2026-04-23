import { create } from 'zustand';
import type { Message } from './chat';

type StreamingMessage = Partial<Pick<Message, 'message_content' | 'reasoning_content' | 'images' | 'usage' | 'model'>>;

interface StreamingChatState {
  sessions: Record<string, Record<string, StreamingMessage>>;
  setStreamingMessage: (sessionId: string, messageId: string, message: StreamingMessage) => void;
  clearStreamingMessage: (sessionId: string, messageId: string) => void;
}

export const useStreamingChatStore = create<StreamingChatState>()((set) => ({
  sessions: {},

  setStreamingMessage: (sessionId, messageId, message) =>
    set((state) => ({
      sessions: {
        ...state.sessions,
        [sessionId]: {
          ...state.sessions[sessionId],
          [messageId]: {
            ...state.sessions[sessionId]?.[messageId],
            ...message,
          },
        },
      },
    })),

  clearStreamingMessage: (sessionId, messageId) =>
    set((state) => {
      const sessionMessages = state.sessions[sessionId];
      if (!sessionMessages?.[messageId]) {
        return state;
      }

      const remainingMessages = { ...sessionMessages };
      delete remainingMessages[messageId];

      if (Object.keys(remainingMessages).length === 0) {
        const remainingSessions = { ...state.sessions };
        delete remainingSessions[sessionId];
        return { sessions: remainingSessions };
      }

      return {
        sessions: {
          ...state.sessions,
          [sessionId]: remainingMessages,
        },
      };
    }),
}));
