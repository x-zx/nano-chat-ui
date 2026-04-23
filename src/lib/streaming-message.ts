import type { Message } from '@/store/chat';
import { useStreamingChatStore } from '@/store/streaming';

type StreamingMetadata = Pick<Message, 'reasoning_content' | 'images' | 'usage' | 'model'>;
type StreamingSnapshot = Pick<Message, 'message_content'> & Partial<StreamingMetadata>;

export function createStreamingMessageController(sessionId: string, messageId: string) {
  let latestContent = '';
  let latestMetadata: Partial<StreamingMetadata> = {};
  let frameId: number | null = null;

  const publish = () => {
    frameId = null;
    useStreamingChatStore.getState().setStreamingMessage(sessionId, messageId, {
      message_content: latestContent,
      ...latestMetadata,
    });
  };

  return {
    push: (content: string, metadata?: Partial<StreamingMetadata>) => {
      latestContent = content;
      if (metadata) {
        latestMetadata = {
          ...latestMetadata,
          ...metadata,
        };
      }

      if (typeof window === 'undefined') {
        publish();
        return;
      }

      if (frameId === null) {
        frameId = window.requestAnimationFrame(publish);
      }
    },

    snapshot: (): StreamingSnapshot => ({
      message_content: latestContent,
      ...latestMetadata,
    }),

    clear: () => {
      if (frameId !== null && typeof window !== 'undefined') {
        window.cancelAnimationFrame(frameId);
        frameId = null;
      }

      useStreamingChatStore.getState().clearStreamingMessage(sessionId, messageId);
    },
  };
}
