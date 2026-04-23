import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import remarkMath from 'remark-math';
import rehypeHighlight from 'rehype-highlight';
import rehypeRaw from 'rehype-raw';
import rehypeKatex from 'rehype-katex';
import 'katex/dist/katex.min.css';
import '@/styles/highlight-theme.css';
import { Copy, Check, RotateCcw, FileText, Info, SquarePen } from 'lucide-react';
import React, { useState, useEffect, useRef } from 'react';
import { Button } from '@/components/ui/button';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Message } from '@/store/chat';
import { useStreamingChatStore } from '@/store/streaming';
import { CodeBlock } from './CodeBlock';
import { MermaidBlock } from './MermaidBlock';
import { useTranslation } from 'react-i18next';

interface ChatMessageProps {
  sessionId: string;
  messageId: string;
  role: 'user' | 'assistant' | 'system';
  content: string;
  reasoning_content?: string;
  images?: string[];
  attachments?: Message['attachments'];
  usage?: Message['usage'];
  model?: Message['model'];
  onRetry?: (messageId: string) => void;
  onEdit?: (messageId: string, newContent: string) => void;
  canRetry?: boolean;
  isLast?: boolean;
}

const extractText = (node: unknown): string => {
  if (typeof node === 'string') return node;
  if (typeof node === 'number') return String(node);
  if (Array.isArray(node)) return node.map(extractText).join('');
  if (typeof node === 'object' && node !== null && 'props' in node) {
    const props = (node as { props: { children?: unknown } }).props;
    if (props && props.children) {
      return extractText(props.children);
    }
  }
  return '';
};

const MemoizedReactMarkdown = React.memo(ReactMarkdown);

const markdownComponents: import('react-markdown').Components = {
  pre: ({ children }) => {
    const codeElement = children as React.ReactElement<{ className?: string, children?: React.ReactNode }>;
    const codeProps = codeElement?.props || {};
    const className = codeProps.className || '';
    const match = /language-(\w+)/.exec(className);
    const language = match ? match[1] : 'text';
    const rawText = extractText(codeProps.children);
    
    if (language === 'mermaid') {
      return <MermaidBlock chart={rawText} />;
    }
    
    return <CodeBlock language={language} rawText={rawText}>{codeProps.children}</CodeBlock>;
  },
  code: ({ inline, className, children, ...props }: React.DetailedHTMLProps<React.HTMLAttributes<HTMLElement>, HTMLElement> & { inline?: boolean }) => {
    if (inline) {
      return (
        <code className="px-1.5 py-0.5 rounded-md bg-zinc-100 dark:bg-zinc-800/60 text-sm font-mono text-zinc-800 dark:text-zinc-200 border border-zinc-200 dark:border-zinc-700/50 break-words" {...props}>
          {children}
        </code>
      );
    }
    return <code className={className} {...props}>{children}</code>;
  },
  p: ({ children }) => <p className="mb-4 last:mb-0 leading-7">{children}</p>,
  a: ({ href, children }) => (
    <a href={href} target="_blank" rel="noopener noreferrer" className="text-blue-500 hover:underline underline-offset-2 break-all">
      {children}
    </a>
  ),
  ul: ({ children }) => <ul className="list-disc pl-6 mb-4 space-y-2">{children}</ul>,
  ol: ({ children }) => <ol className="list-decimal pl-6 mb-4 space-y-2">{children}</ol>,
  li: ({ children }) => <li className="leading-normal">{children}</li>,
  details: ({ children, ...props }) => (
    <details className="my-4 rounded-lg border border-border/40 bg-muted/10 overflow-hidden [&_summary::-webkit-details-marker]:hidden" {...props}>
      {children}
    </details>
  ),
  summary: ({ children, ...props }) => (
    <summary className="flex cursor-pointer items-center gap-2 px-3 py-2 text-sm font-medium text-foreground/80 hover:bg-muted/30 transition-colors select-none" {...props}>
      {children}
    </summary>
  ),
  div: ({ className, children, ...props }: React.HTMLAttributes<HTMLDivElement>) => (
    <div className={className} {...props}>{children}</div>
  ),
  img: ({ src, alt }) => {
    if (!src) return null;
    return (
      <img 
        src={src} 
        alt={alt || 'image'} 
        className="max-w-full rounded-xl border shadow-sm my-4" 
        loading="lazy"
      />
    );
  },
};

const remarkPluginsList = [remarkGfm, remarkMath];
const rehypePluginsList = [rehypeRaw, rehypeHighlight, rehypeKatex];

function ChatMessageInner({ sessionId, messageId, role, content, reasoning_content, images, attachments, usage, model, onRetry, onEdit, canRetry, isLast }: ChatMessageProps) {
  const { t } = useTranslation();
  const [isCopied, setIsCopied] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const streamingMessage = useStreamingChatStore((state) => state.sessions[sessionId]?.[messageId]);
  const effectiveContent = streamingMessage?.message_content ?? content;
  const effectiveReasoning = streamingMessage?.reasoning_content ?? reasoning_content;
  const effectiveImages = streamingMessage?.images ?? images;
  const effectiveUsage = streamingMessage?.usage ?? usage;
  const effectiveModel = streamingMessage?.model ?? model;
  const [editContent, setEditContent] = useState(effectiveContent);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const isUser = role === 'user';
  const isWaiting = !isUser && !effectiveContent && !effectiveReasoning && (!effectiveImages || effectiveImages.length === 0);

  useEffect(() => {
    setEditContent(effectiveContent);
  }, [effectiveContent]);

  useEffect(() => {
    if (isEditing && textareaRef.current) {
      textareaRef.current.style.height = 'auto';
      textareaRef.current.style.height = `${textareaRef.current.scrollHeight}px`;
    }
  }, [isEditing, editContent]);

  const handleCopy = () => {
    navigator.clipboard.writeText(effectiveContent);
    setIsCopied(true);
    setTimeout(() => setIsCopied(false), 2000);
  };

  return (
    <div className={`group flex w-full ${isUser ? 'justify-end' : 'justify-start'}`}>
      {isUser ? (
        // User message: right-aligned bubble
        <div className={`flex flex-col items-end ${isEditing ? 'w-full max-w-full' : 'max-w-[75%]'}`}>
          <div className={`rounded-3xl bg-muted/80 px-5 py-3 text-foreground/90 ${isEditing ? 'w-full' : ''}`}>
            {isEditing ? (
              <div className="flex flex-col gap-3">
                <textarea 
                  ref={textareaRef}
                  className="w-full min-h-[40px] p-0 bg-transparent border-0 resize-none overflow-hidden focus:outline-none focus:ring-0 text-sm"
                  value={editContent}
                  onChange={e => setEditContent(e.target.value)}
                  autoFocus
                />
                <div className="flex justify-end gap-2">
                  <Button 
                    variant="ghost" 
                    size="sm" 
                    className="h-8 px-4 text-xs rounded-full bg-background/50 hover:bg-background/80" 
                    onClick={() => { setIsEditing(false); setEditContent(content); }}
                  >
                    {t('common.cancel', 'Cancel')}
                  </Button>
                  <Button 
                    variant="default" 
                    size="sm" 
                    className="h-8 px-4 text-xs rounded-full" 
                    onClick={() => { setIsEditing(false); onEdit?.(messageId, editContent); }}
                    disabled={!editContent.trim() || editContent === effectiveContent}
                  >
                    {t('common.save', 'Save')}
                  </Button>
                </div>
              </div>
            ) : (
              <>
                {(effectiveImages && effectiveImages.length > 0 || (attachments && attachments.length > 0)) && (
                  <div className="flex flex-wrap gap-2 mb-3">
                    {effectiveImages?.map((img, i) => (
                      <img 
                        key={i} 
                        src={img} 
                        alt="Attachment" 
                        className="h-16 max-w-full sm:max-w-xs rounded-xl object-cover border shadow-sm" 
                      />
                    ))}
                    {attachments?.map((attachment) => (
                      <div key={attachment.id} className="flex items-center gap-3 px-3 h-16 bg-background/40 backdrop-blur-md rounded-xl border border-border/40 max-w-xs cursor-default hover:bg-background/60 transition-colors" title={attachment.name}>
                        <div className="flex items-center justify-center w-8 h-8 rounded-lg bg-background/50 border border-border/20 shrink-0">
                          <FileText className="w-4 h-4 text-primary/60" />
                        </div>
                        <div className="flex flex-col min-w-0">
                          <span className="text-sm font-medium truncate text-foreground/80">{attachment.name}</span>
                          <span className="text-[10px] font-medium text-muted-foreground/70 uppercase tracking-wider mt-0.5">{attachment.name.split('.').pop()} DOC</span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
                <div className="whitespace-pre-wrap break-words overflow-hidden leading-relaxed">{effectiveContent}</div>
              </>
            )}
          </div>

          {/* Actions for User Message */}
          {!isEditing && (
            <div className={`mt-1 flex items-center gap-1 text-muted-foreground/60 transition-opacity ${isLast ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'}`}>
              {onEdit && (
                <Button 
                  variant="ghost" 
                  size="icon" 
                  className="h-8 w-8 text-muted-foreground hover:text-foreground"
                  onClick={() => setIsEditing(true)}
                  title={t('chat.edit', 'Edit')}
                >
                  <SquarePen className="w-4 h-4" />
                </Button>
              )}
              <Button 
                variant="ghost" 
                size="icon" 
                className="h-8 w-8 text-muted-foreground hover:text-foreground"
                onClick={handleCopy}
                title={t('chat.copy_message', 'Copy message')}
              >
                {isCopied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
              </Button>
            </div>
          )}
        </div>
      ) : (
        // AI message: left-aligned, no bubble, with action area
        <div className="flex w-full max-w-full">
          <div className="flex-1 min-w-0 pt-1">
            {isWaiting ? (
              <div className="flex items-center h-[28px]">
                <div className="w-3.5 h-3.5 rounded-full bg-foreground animate-gpt-pulse"></div>
              </div>
            ) : (
              <>
                {effectiveReasoning && (
                  <details className="mb-4 rounded-lg border border-border/50 bg-muted/30 [&_summary::-webkit-details-marker]:hidden">
                    <summary className="flex cursor-pointer items-center gap-2 px-3 py-2 text-sm font-medium text-muted-foreground hover:text-foreground">
                      <span className="flex h-3.5 w-3.5 items-center justify-center rounded-full border border-current text-[9px] opacity-70">i</span>
                      {t('chat.thinking_process', 'Thinking Process')}
                    </summary>
                    <div className="border-t border-border/50 px-4 py-3 text-sm text-muted-foreground/80 whitespace-pre-wrap font-mono break-words">
                      {effectiveReasoning}
                    </div>
                  </details>
                )}
                {effectiveImages && effectiveImages.length > 0 && (
                  <div className="flex flex-wrap gap-2 mb-4">
                    {effectiveImages.map((img, i) => (
                      <img 
                        key={i} 
                        src={img} 
                        alt="Generated" 
                        className="max-w-full rounded-xl border shadow-sm" 
                        loading="lazy"
                      />
                    ))}
                  </div>
                )}
                <div className="prose prose-p:leading-relaxed dark:prose-invert max-w-none prose-pre:bg-transparent prose-pre:p-0 prose-pre:m-0 overflow-hidden break-words">
                  <MemoizedReactMarkdown
                    remarkPlugins={remarkPluginsList}
                    rehypePlugins={rehypePluginsList}
                  components={markdownComponents}
                  urlTransform={(value: string) => {
                      if (value.startsWith('data:image/')) return value;
                      return value;
                    }}
                  >
                    {effectiveContent}
                  </MemoizedReactMarkdown>
                </div>
              </>
            )}

            {/* Actions */}
            {!isWaiting && (
              <div className={`mt-2 flex items-center gap-1 text-muted-foreground/60 transition-opacity ${isLast ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'}`}>
                <Button 
                  variant="ghost" 
                  size="icon" 
                  className="h-8 w-8 text-muted-foreground hover:text-foreground"
                  onClick={handleCopy}
                  title={t('chat.copy_message', 'Copy message')}
                >
                  {isCopied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                </Button>
                {onRetry && canRetry && (
                  <Button 
                    variant="ghost" 
                    size="icon" 
                    className="h-8 w-8 text-muted-foreground hover:text-foreground"
                    onClick={() => onRetry(messageId)}
                    title={t('chat.regenerate', 'Regenerate response')}
                  >
                    <RotateCcw className="w-4 h-4" />
                  </Button>
                )}
                {(effectiveUsage || effectiveModel) && (
                  <Popover>
                    <PopoverTrigger asChild>
                      <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground hover:text-foreground">
                        <Info className="w-4 h-4" />
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent 
                      side="top" 
                      align="start" 
                      className="w-auto p-3 rounded-xl bg-background/95 backdrop-blur-sm shadow-md border-border/40 text-xs"
                    >
                      <div className="flex flex-col gap-2 min-w-[160px]">
                        <div className="flex items-center justify-between gap-4">
                          <span className="text-muted-foreground">Model</span>
                          <span className="font-mono text-foreground font-medium">{effectiveModel || 'Unknown'}</span>
                        </div>
                        {effectiveUsage && (
                          <>
                            <div className="h-px w-full bg-border/40 my-0.5" />
                            <div className="flex items-center justify-between gap-4">
                              <span className="text-muted-foreground">Prompt</span>
                              <span className="font-mono text-foreground tabular-nums">{effectiveUsage.prompt_tokens?.toLocaleString() || 0}</span>
                            </div>
                            <div className="flex items-center justify-between gap-4">
                              <span className="text-muted-foreground">Completion</span>
                              <span className="font-mono text-foreground tabular-nums">{effectiveUsage.completion_tokens?.toLocaleString() || 0}</span>
                            </div>
                            <div className="flex items-center justify-between gap-4">
                              <span className="text-muted-foreground font-medium">Total</span>
                              <span className="font-mono font-medium text-foreground tabular-nums">{effectiveUsage.total_tokens?.toLocaleString() || 0}</span>
                            </div>
                            {effectiveUsage.cost !== undefined && (
                              <div className="flex items-center justify-between gap-4">
                                <span className="text-muted-foreground font-medium">Cost</span>
                                <span className="font-mono font-medium text-foreground tabular-nums">{parseFloat(effectiveUsage.cost.toFixed(6))}</span>
                              </div>
                            )}
                          </>
                        )}
                      </div>
                    </PopoverContent>
                  </Popover>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export const ChatMessage = React.memo(ChatMessageInner, (prev, next) => (
  prev.sessionId === next.sessionId &&
  prev.messageId === next.messageId &&
  prev.role === next.role &&
  prev.content === next.content &&
  prev.reasoning_content === next.reasoning_content &&
  prev.images === next.images &&
  prev.attachments === next.attachments &&
  prev.usage === next.usage &&
  prev.model === next.model &&
  prev.canRetry === next.canRetry &&
  prev.isLast === next.isLast
));
