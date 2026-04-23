import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { ArrowUp, Mic, Paperclip, X, Square, FileText, ImagePlus, Wrench, Globe } from "lucide-react";
import { useState, useRef, useEffect } from "react";
import { useChatStore } from "@/store/chat";
import { useSettingsStore } from "@/store/settings";
import { createStreamingMessageController } from "@/lib/streaming-message";
import { fetchOpenAIChatStream, fetchOpenAITranscription, generateChatTitle } from "@/lib/openai";
import { parseFileToMarkdown } from "@/lib/file-parser";
import { compressImage } from "@/lib/image-utils";
import { v4 as uuidv4 } from "uuid";
import { useTranslation } from "react-i18next";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";

// Type definitions for Web Speech API
interface SpeechRecognitionEvent {
  resultIndex: number;
  results: {
    [index: number]: {
      [index: number]: {
        transcript: string;
      };
      isFinal: boolean;
    };
    length: number;
  };
}

interface SpeechRecognitionErrorEvent {
  error: string;
}

interface SpeechRecognition extends EventTarget {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  start: () => void;
  stop: () => void;
  abort: () => void;
  onresult: (event: SpeechRecognitionEvent) => void;
  onerror: (event: SpeechRecognitionErrorEvent) => void;
  onend: () => void;
}

declare global {
  interface Window {
    SpeechRecognition?: {
      new (): SpeechRecognition;
    };
    webkitSpeechRecognition?: {
      new (): SpeechRecognition;
    };
  }
}

export function ChatInput() {
  const { t } = useTranslation();
  const [input, setInput] = useState("");
  const [isComposing, setIsComposing] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [selectedTools, setSelectedTools] = useState<string[]>([]);
  const [selectedImages, setSelectedImages] = useState<string[]>([]);
  const [selectedAttachments, setSelectedAttachments] = useState<{id: string; name: string; type: string; content: string; is_text: boolean}[]>([]);
  
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const recognitionRef = useRef<SpeechRecognition | null>(null);

  const { active_session_id, addMessage, updateMessage, createSession, isLoading, setIsLoading, setAbortController, stopGeneration } = useChatStore();
  const { stt_method, search_service, tavily_api_key } = useSettingsStore();

  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = "auto";
      textareaRef.current.style.height = `${Math.min(textareaRef.current.scrollHeight, 200)}px`;
    }
  }, [input]);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files) return;
    
    for (const file of Array.from(files)) {
      if (file.type.startsWith('image/')) {
        // If file is larger than 1MB, compress it
        if (file.size > 1024 * 1024) {
          try {
            const compressed = await compressImage(file);
            setSelectedImages(prev => [...prev, compressed]);
          } catch (err) {
            console.error("Failed to compress image:", err);
            // Fallback to original
            const reader = new FileReader();
            reader.onload = (event) => {
              const result = event.target?.result as string;
              if (result) {
                setSelectedImages(prev => [...prev, result]);
              }
            };
            reader.readAsDataURL(file);
          }
        } else {
          const reader = new FileReader();
          reader.onload = (event) => {
            const result = event.target?.result as string;
            if (result) {
              setSelectedImages(prev => [...prev, result]);
            }
          };
          reader.readAsDataURL(file);
        }
      } else {
        // Document parsing
        const { text } = await parseFileToMarkdown(file);
        
        if (text) {
          setSelectedAttachments(prev => [...prev, {
            id: uuidv4(),
            name: file.name,
            type: file.type || 'application/octet-stream',
            content: text,
            is_text: true
          }]);
        } else {
          // Fallback to base64 if parsing fails or unsupported
          const reader = new FileReader();
          reader.onload = (event) => {
            const result = event.target?.result as string;
            if (result) {
              setSelectedAttachments(prev => [...prev, {
                id: uuidv4(),
                name: file.name,
                type: file.type || 'application/octet-stream',
                content: result,
                is_text: false
              }]);
            }
          };
          reader.readAsDataURL(file);
        }
      }
    }
    // reset input so the same file can be selected again
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const removeImage = (index: number) => {
    setSelectedImages(prev => prev.filter((_, i) => i !== index));
  };

  const removeAttachment = (id: string) => {
    setSelectedAttachments(prev => prev.filter(a => a.id !== id));
  };

  const startRecording = async () => {
    if (stt_method === 'browser') {
      const SpeechRecognitionConstructor = window.SpeechRecognition || window.webkitSpeechRecognition;
      if (!SpeechRecognitionConstructor) {
        alert(t('chat.stt_browser_not_supported', "Your browser does not support Web Speech API. Please switch to OpenAI Whisper API in settings or use a different browser."));
        return;
      }

      try {
        const recognition = new SpeechRecognitionConstructor();
        recognition.continuous = true;
        recognition.interimResults = true;
        recognition.lang = 'zh-CN'; // TODO: Consider adding language selection to settings, default to zh-CN

        // Use a variable to track the initial input content when recording starts
        const initialInput = input;
        
        recognition.onresult = (event) => {
          let currentTranscript = '';
          for (let i = 0; i < event.results.length; i++) {
            currentTranscript += event.results[i][0].transcript;
          }
          setInput((initialInput ? initialInput + ' ' : '') + currentTranscript);
        };

        recognition.onerror = (event) => {
          console.error("Speech recognition error", event.error);
          if (event.error !== 'no-speech') {
            alert(`${t('chat.stt_error', 'Speech recognition error')}: ${event.error}`);
          }
        };

        recognition.onend = () => {
          setIsRecording(false);
        };

        recognitionRef.current = recognition;
        recognition.start();
        setIsRecording(true);
      } catch (error) {
        console.error("Failed to start speech recognition:", error);
        alert(t('chat.stt_start_failed', "Failed to start speech recognition, please check microphone permissions."));
      }
    } else {
      // API (Whisper) mode
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        const mediaRecorder = new MediaRecorder(stream);
        mediaRecorderRef.current = mediaRecorder;
        audioChunksRef.current = [];

        mediaRecorder.ondataavailable = (event) => {
          if (event.data.size > 0) {
            audioChunksRef.current.push(event.data);
          }
        };

        mediaRecorder.onstop = async () => {
          const audioBlob = new Blob(audioChunksRef.current, { type: 'audio/webm' });
          try {
            setIsLoading(true);
            const transcription = await fetchOpenAITranscription(audioBlob);
            setInput((prev) => (prev ? prev + " " + transcription : transcription));
          } catch (error) {
            console.error("Transcription error:", error);
            alert(t('chat.stt_api_failed', "Speech recognition failed, please check API configuration"));
          } finally {
            setIsLoading(false);
            setIsRecording(false);
            // Stop all tracks
            stream.getTracks().forEach(track => track.stop());
          }
        };

        mediaRecorder.start();
        setIsRecording(true);
      } catch (error) {
        console.error("Microphone access error:", error);
        alert(t('chat.mic_access_error', "Cannot access microphone, please check permission settings"));
      }
    }
  };

  const stopRecording = () => {
    if (isRecording) {
      if (stt_method === 'browser' && recognitionRef.current) {
        recognitionRef.current.stop();
      } else if (mediaRecorderRef.current) {
        mediaRecorderRef.current.stop();
      }
      setIsRecording(false);
    }
  };

  const handleSubmit = async () => {
    if ((!input.trim() && selectedImages.length === 0 && selectedAttachments.length === 0) || isLoading) return;
    
    let target_session_id = active_session_id;
    if (!target_session_id) {
      target_session_id = createSession();
    }

    const currentSession = useChatStore.getState().sessions.find((s) => s.session_id === target_session_id);
    if (!currentSession) return;

    const isFirstMessage = currentSession.messages.length === 0;

    const userMessageContent = input.trim();
    const currentImages = [...selectedImages];
    const currentAttachments = [...selectedAttachments];
    setInput("");
    setSelectedImages([]);
    setSelectedAttachments([]);
    setIsLoading(true);

    // Stop recording when sending message
    if (isRecording) {
      stopRecording();
    }

    // 1. Add user message
    addMessage(target_session_id, {
      role: "user",
      message_content: userMessageContent,
      images: currentImages.length > 0 ? currentImages : undefined,
      attachments: currentAttachments.length > 0 ? currentAttachments : undefined,
    });

    // Generate title asynchronously if it's the first message and auto generation is enabled
    if (isFirstMessage && userMessageContent && useSettingsStore.getState().auto_generate_title) {
      generateChatTitle(userMessageContent).then((title) => {
        if (title) {
          useChatStore.getState().updateSessionTitle(target_session_id!, title);
        }
      }).catch(err => console.error("Failed to generate title:", err));
    }

    // 2. Prepare context for the assistant
    const contextMessages = [
      ...currentSession.messages,
      { 
        role: "user" as const, 
        message_content: userMessageContent, 
        images: currentImages.length > 0 ? currentImages : undefined,
        attachments: currentAttachments.length > 0 ? currentAttachments : undefined
      },
    ];

    // 3. Add a blank assistant message and get its ID
    const assistantMessageId = addMessage(target_session_id, {
      role: "assistant",
      message_content: "",
    });

    const abortController = new AbortController();
    const streamController = createStreamingMessageController(target_session_id, assistantMessageId);
    setAbortController(abortController);

    // 4. Fetch stream
    try {
      await fetchOpenAIChatStream(
        contextMessages,
        selectedTools,
        (textChunk, metadata) => {
          streamController.push(textChunk, metadata);
        },
        () => {
          const { message_content, ...metadata } = streamController.snapshot();
          streamController.clear();
          updateMessage(target_session_id!, assistantMessageId, message_content, metadata);
          setIsLoading(false);
          setAbortController(null);
        },
        (error: Error) => {
          streamController.clear();
          if (error.name === 'AbortError') {
            setIsLoading(false);
            setAbortController(null);
            
            // If the message is completely empty, update it so it doesn't show the loading animation
            const currentSession = useChatStore.getState().sessions.find((s) => s.session_id === target_session_id);
            const currentMessage = currentSession?.messages.find((m) => m.message_id === assistantMessageId);
            if (currentMessage && !currentMessage.message_content && !currentMessage.reasoning_content && (!currentMessage.images || currentMessage.images.length === 0)) {
              updateMessage(target_session_id!, assistantMessageId, "**Error:** Aborted");
            }
            return;
          }
          updateMessage(target_session_id!, assistantMessageId, `**Error:** ${error.message}`);
          setIsLoading(false);
          setAbortController(null);
        },
        abortController.signal
      );
    } catch (error) {
      streamController.clear();
      // Catch any synchronous errors that might be thrown before the stream starts
      if (error instanceof Error && error.name !== 'AbortError') {
        updateMessage(target_session_id!, assistantMessageId, `**Error:** ${error.message}`);
      }
      setIsLoading(false);
      setAbortController(null);
    }
  };

  const handleStop = () => {
    stopGeneration();
  };

  return (
    <div className="relative w-full max-w-3xl mx-auto p-4 md:px-6 lg:px-8 pb-2 md:pb-8">
      <div className="relative flex flex-col w-full px-3 py-2 border shadow-sm rounded-3xl bg-background dark:bg-card focus-within:ring-2 focus-within:ring-primary/20 transition-all">
        
        {/* Attachment preview area */}
        {(selectedImages.length > 0 || selectedAttachments.length > 0) && (
          <div className="flex gap-2 px-2 pt-2 pb-1 overflow-x-auto">
            {selectedImages.map((img, i) => (
              <div key={i} className="relative w-14 h-14 shrink-0 rounded-xl overflow-hidden border shadow-sm group">
                <img src={img} alt="preview" className="w-full h-full object-cover" />
                <button 
                  onClick={() => removeImage(i)} 
                  className="absolute top-1 right-1 bg-black/60 text-white rounded-full p-0.5 opacity-0 group-hover:opacity-100 transition-opacity"
                >
                  <X className="w-3 h-3" />
                </button>
              </div>
            ))}
            {selectedAttachments.map((attachment) => (
              <div key={attachment.id} className="relative flex items-center gap-3 px-3 w-48 h-14 shrink-0 rounded-xl border border-border/50 group bg-muted/20 hover:bg-muted/40 transition-colors" title={attachment.name}>
                <div className="flex items-center justify-center w-8 h-8 rounded-lg bg-background/80 border border-border/30 shrink-0">
                  <FileText className="w-4 h-4 text-primary/60" />
                </div>
                <div className="flex flex-col min-w-0 flex-1">
                  <span className="text-sm font-medium truncate text-foreground/80">
                    {attachment.name}
                  </span>
                  <span className="text-[10px] font-medium text-muted-foreground/80 uppercase tracking-wider mt-0.5">
                    {attachment.name.split('.').pop()} DOC
                  </span>
                </div>
                <button 
                  onClick={() => removeAttachment(attachment.id)} 
                  className="absolute -top-1.5 -right-1.5 bg-foreground/90 text-background rounded-full p-1 opacity-0 group-hover:opacity-100 transition-opacity z-10 hover:bg-foreground"
                >
                  <X className="w-3 h-3" />
                </button>
              </div>
            ))}
          </div>
        )}

        <Textarea
          ref={textareaRef}
          tabIndex={0}
          rows={1}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onCompositionStart={() => setIsComposing(true)}
          onCompositionEnd={() => setIsComposing(false)}
          placeholder={t('chat.type_message')}
          spellCheck={false}
          className="min-h-[56px] w-full resize-none bg-transparent dark:bg-transparent px-2 py-3 focus-visible:ring-0 border-0 shadow-none sm:text-sm"
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey && !isComposing) {
              e.preventDefault();
              handleSubmit();
            }
          }}
        />

        <div className="flex items-center justify-between pt-1 px-1">
          <div className="flex items-center gap-1">
            <input 
              type="file" 
              multiple 
              accept="image/*,.txt,.md,.csv,.json,.pdf,.docx,.js,.ts,.html,.css,.py,.java,.c,.cpp" 
              className="hidden" 
              ref={fileInputRef} 
              onChange={handleFileChange} 
            />
            <Button 
              variant="ghost" 
              size="icon" 
              className="w-8 h-8 rounded-full hover:bg-black/5 dark:hover:bg-white/5 text-muted-foreground"
              onClick={() => fileInputRef.current?.click()}
            >
              <Paperclip className="w-4 h-4" />
            </Button>
            <Button 
              variant="ghost" 
              size="icon" 
              className={`w-8 h-8 rounded-full hover:bg-black/5 dark:hover:bg-white/5 transition-colors ${
                isRecording ? "text-destructive bg-destructive/10 animate-pulse hover:bg-destructive/20 hover:text-destructive" : "text-muted-foreground"
              }`}
              onClick={isRecording ? stopRecording : startRecording}
              title={isRecording ? "Stop recording" : "Start voice input"}
            >
              {isRecording ? <Square className="w-4 h-4 fill-current" /> : <Mic className="w-4 h-4" />}
            </Button>
            
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon"
                  className="w-8 h-8 rounded-full text-muted-foreground hover:bg-black/5 dark:hover:bg-white/5 transition-colors"
                  title={t('chat.tools')}
                >
                  <Wrench className="w-4 h-4" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent side="top" align="start" className="w-40">
                <DropdownMenuItem 
                  onClick={() => {
                    if (!selectedTools.includes('generate_image')) {
                      setSelectedTools([...selectedTools, 'generate_image']);
                    }
                  }}
                  disabled={selectedTools.includes('generate_image')}
                >
                  <ImagePlus className="w-4 h-4 mr-2" />
                  {t('chat.tool_generate_image')}
                </DropdownMenuItem>

                {search_service === 'tavily' && tavily_api_key && (
                  <DropdownMenuItem 
                    onClick={() => {
                      if (!selectedTools.includes('web_search')) {
                        setSelectedTools([...selectedTools, 'web_search']);
                      }
                    }}
                    disabled={selectedTools.includes('web_search')}
                  >
                    <Globe className="w-4 h-4 mr-2" />
                    {t('settings.search')}
                  </DropdownMenuItem>
                )}
              </DropdownMenuContent>
            </DropdownMenu>

            {selectedTools.map(tool => (
              <div 
                key={tool} 
                className="flex items-center gap-1.5 text-blue-500 dark:text-blue-400 text-sm font-medium animate-in fade-in zoom-in-95 px-1"
              >
                {tool === 'generate_image' && <ImagePlus className="w-4 h-4" />}
                {tool === 'web_search' && <Globe className="w-4 h-4" />}
                <span>{tool === 'generate_image' ? t('chat.tool_generate_image') : (tool === 'web_search' ? t('settings.search') : tool)}</span>
                <button 
                  onClick={() => setSelectedTools(selectedTools.filter(t => t !== tool))} 
                  className="hover:bg-blue-500/10 rounded-full p-0.5 transition-colors ml-0.5"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
          
          {isLoading ? (
            <Button 
              onClick={handleStop}
              size="icon" 
              className="group relative w-8 h-8 rounded-full bg-primary text-primary-foreground transition-all duration-300 shadow-sm hover:bg-primary/90"
              title={t('chat.stop', 'Stop')}
            >
              <div className="w-2.5 h-2.5 rounded-[2px] bg-current group-hover:scale-90 transition-transform duration-300" />
            </Button>
          ) : (
            <Button 
              disabled={input.trim() === "" && selectedImages.length === 0 && selectedAttachments.length === 0}
              onClick={handleSubmit}
              size="icon" 
              className="w-8 h-8 rounded-full bg-primary text-primary-foreground transition-all duration-200 hover:scale-105 disabled:opacity-50 disabled:scale-100"
            >
              <ArrowUp className="w-4 h-4" />
            </Button>
          )}
        </div>
      </div>
      
      <div className="text-center mt-2 px-4 text-xs text-muted-foreground/60">
        {t('chat.footer_info', 'ChatGPT can make mistakes. Consider verifying important information.')}
      </div>
    </div>
  );
}
