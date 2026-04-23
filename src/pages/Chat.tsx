import { ChatInput } from "@/components/chat/ChatInput";
import { ModelSelector } from "@/components/chat/ModelSelector";
import { ChatMessage } from "@/components/chat/ChatMessage";
import { ScrollArea } from "@/components/ui/scroll-area";
import { useChatStore } from "@/store/chat";
import { createStreamingMessageController } from "@/lib/streaming-message";
import { fetchOpenAIChatStream } from "@/lib/openai";
import { useMemo, useRef, useEffect, useCallback } from "react";
import { MoreHorizontal, Download, PanelLeftOpen, SquarePen } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useTranslation } from "react-i18next";
import { MobileSidebar } from "@/components/layout/Sidebar";
import { useSettingsStore } from "@/store/settings";

export function Chat() {
  const { t } = useTranslation();
  const sessions = useChatStore((state) => state.sessions);
  const active_session_id = useChatStore((state) => state.active_session_id);
  const updateMessage = useChatStore((state) => state.updateMessage);
  const createSession = useChatStore((state) => state.createSession);
  const isLoading = useChatStore((state) => state.isLoading);
  const setIsLoading = useChatStore((state) => state.setIsLoading);
  const setAbortController = useChatStore((state) => state.setAbortController);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const { sidebar_collapsed, setSettings } = useSettingsStore();

  const activeSession = useMemo(
    () => sessions.find((s) => s.session_id === active_session_id),
    [sessions, active_session_id]
  );

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [activeSession?.messages?.length]);

  const handleDownloadMd = () => {
    if (!activeSession) return;
    
    let mdContent = `# ${activeSession.title || 'Chat History'}\n\n`;
    
    activeSession.messages.forEach((msg) => {
      const roleName = msg.role === 'user' ? 'User' : 'Assistant';
      mdContent += `### ${roleName}\n\n`;
      mdContent += `${msg.message_content}\n\n`;
    });

    const blob = new Blob([mdContent], { type: 'text/markdown;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${activeSession.title || 'chat'}.md`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleRetry = useCallback(async (messageId: string) => {
    if (!activeSession || !active_session_id || isLoading) return;
    
    // Find the message index to retry
    const messageIndex = activeSession.messages.findIndex(m => m.message_id === messageId);
    if (messageIndex === -1) return;
    
    // Only allow retrying assistant messages
    const messageToRetry = activeSession.messages[messageIndex];
    if (messageToRetry.role !== 'assistant') return;

    setIsLoading(true);

    // Get context up to this message (excluding this message itself)
    const contextMessages = activeSession.messages.slice(0, messageIndex);

    // Clear the current message content and metadata
    updateMessage(active_session_id, messageId, "", { reasoning_content: undefined, usage: undefined, model: undefined });

    const abortController = new AbortController();
    const streamController = createStreamingMessageController(active_session_id, messageId);
    setAbortController(abortController);

    try {
      await fetchOpenAIChatStream(
        contextMessages,
        [], // No tools selected for retry by default, or you can extract them from the message if stored
        (textChunk, metadata) => {
          streamController.push(textChunk, metadata);
        },
        () => {
          const { message_content, ...metadata } = streamController.snapshot();
          streamController.clear();
          updateMessage(active_session_id, messageId, message_content, metadata);
          setIsLoading(false);
          setAbortController(null);
        },
        (error: Error) => {
          streamController.clear();
          if (error.name === 'AbortError') {
            setIsLoading(false);
            setAbortController(null);
            
            const currentSession = useChatStore.getState().sessions.find((s) => s.session_id === active_session_id);
            const currentMessage = currentSession?.messages.find((m) => m.message_id === messageId);
            if (currentMessage && !currentMessage.message_content && !currentMessage.reasoning_content && (!currentMessage.images || currentMessage.images.length === 0)) {
              updateMessage(active_session_id, messageId, "**Error:** Aborted");
            }
            return;
          }
          updateMessage(active_session_id, messageId, `**Error:** ${error.message}`);
          setIsLoading(false);
          setAbortController(null);
        },
        abortController.signal
      );
    } catch (error) {
      streamController.clear();
      if (error instanceof Error && error.name !== 'AbortError') {
        updateMessage(active_session_id, messageId, `**Error:** ${error instanceof Error ? error.message : String(error)}`);
      }
      setIsLoading(false);
      setAbortController(null);
    }
  }, [activeSession, active_session_id, isLoading, setAbortController, setIsLoading, updateMessage]);

  const handleEdit = useCallback((messageId: string, newContent: string) => {
    if (!activeSession) return;
    updateMessage(activeSession.session_id, messageId, newContent);
  }, [activeSession, updateMessage]);

  return (
    <div className="flex-1 flex flex-col h-full relative min-h-0 overflow-hidden">
      {/* Header Area */}
      <header className="absolute top-0 left-0 right-0 z-10 p-3 md:p-4 flex items-center justify-between bg-gradient-to-b from-background via-background/80 to-transparent pointer-events-none">
        <div className="flex items-center gap-2 pointer-events-auto">
          <MobileSidebar />
          {sidebar_collapsed && (
            <Button 
              variant="ghost" 
              size="icon" 
              className="hidden md:flex h-8 w-8 rounded-full"
              onClick={() => setSettings({ sidebar_collapsed: false })}
              title={t('sidebar.expand', 'Expand sidebar')}
            >
              <PanelLeftOpen className="h-4 w-4 text-foreground/70" />
            </Button>
          )}
          <ModelSelector />
        </div>
        <div className="pointer-events-auto flex items-center gap-1">
          <Button 
            variant="ghost" 
            size="icon" 
            className="md:hidden h-8 w-8 rounded-full"
            onClick={() => createSession()}
            title={t('sidebar.new_chat', 'New chat')}
          >
            <SquarePen className="h-4 w-4 text-foreground/70" />
          </Button>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="icon" className="h-8 w-8 rounded-full">
                <MoreHorizontal className="h-4 w-4 text-foreground/70" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-48">
              <DropdownMenuItem onClick={handleDownloadMd} disabled={!activeSession || activeSession.messages.length === 0} className="cursor-pointer">
                <Download className="mr-2 h-4 w-4" />
                <span>{t('chat.download_md', 'Download chat history (.md)')}</span>
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </header>

      <ScrollArea className="flex-1 min-h-0 px-4 md:px-6 lg:px-8">
        <div className="w-full max-w-3xl mx-auto pt-20 flex flex-col min-h-full">
          {!activeSession || activeSession.messages.length === 0 ? (
            <div className="flex flex-col items-center justify-center mt-[20vh] text-center space-y-4">
                <h2 className="text-2xl font-normal">{t('chat.how_can_i_help', 'How can I help you today?')}</h2>
              </div>
          ) : (
            <div className="space-y-6">
              {activeSession.messages.map((msg, index) => (
                <ChatMessage 
                  key={msg.message_id}
                  sessionId={activeSession.session_id}
                  messageId={msg.message_id}
                  role={msg.role}
                  content={msg.message_content}
                  reasoning_content={msg.reasoning_content}
                  images={msg.images}
                  attachments={msg.attachments}
                  usage={msg.usage}
                  model={msg.model}
                  onRetry={msg.role === 'assistant' ? handleRetry : undefined}
                  onEdit={handleEdit}
                  canRetry={msg.role === 'assistant' && !isLoading}
                  isLast={index === activeSession.messages.length - 1}
                />
              ))}
            </div>
          )}
          {/* Spacer to prevent input from covering messages */}
          <div className="h-56 md:h-64 shrink-0" ref={messagesEndRef} />
        </div>
      </ScrollArea>

      {/* Input Area anchored to bottom */}
      <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-background via-background to-transparent pt-10 pointer-events-none">
        <div className="pointer-events-auto">
          <ChatInput />
        </div>
      </div>
    </div>
  );
}
