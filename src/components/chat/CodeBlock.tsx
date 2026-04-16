import React, { useState, useCallback, useRef, useEffect } from 'react';
import { Check, Copy, Maximize2, ExternalLink, Code2, Code, Play } from 'lucide-react';
import { Button } from '@/components/ui/button';

interface CodeBlockProps {
  language: string;
  rawText: string;
  children: React.ReactNode;
}

export function CodeBlock({ language, rawText, children }: CodeBlockProps) {
  const [isCopied, setIsCopied] = useState(false);
  const [activeTab, setActiveTab] = useState<'code' | 'preview'>('code');
  const iframeRef = useRef<HTMLIFrameElement>(null);

  const handleCopy = useCallback(() => {
    navigator.clipboard.writeText(rawText);
    setIsCopied(true);
    setTimeout(() => setIsCopied(false), 2000);
  }, [rawText]);

  const isHtml = language === 'html' || language === 'xml';

  const openInNewWindow = () => {
    const newWindow = window.open('', '_blank');
    if (newWindow) {
      newWindow.document.write(rawText);
      newWindow.document.close();
    }
  };

  const toggleFullScreen = () => {
    if (iframeRef.current) {
      if (iframeRef.current.requestFullscreen) {
        iframeRef.current.requestFullscreen();
      }
    }
  };

  useEffect(() => {
    if (activeTab === 'preview' && iframeRef.current) {
      const doc = iframeRef.current.contentDocument;
      if (doc) {
        doc.open();
        doc.write(rawText);
        doc.close();
      }
    }
  }, [activeTab, rawText]);

  return (
    <div className="my-6 rounded-xl overflow-hidden bg-zinc-50 dark:bg-[#0d1117] border border-zinc-200 dark:border-zinc-800 shadow-sm group">
      <div className="flex items-center justify-between px-4 py-2 bg-zinc-100 dark:bg-zinc-900/50 border-b border-zinc-200 dark:border-zinc-800">
        <div className="flex items-center gap-2">
          <Code2 className="w-4 h-4 text-zinc-500 dark:text-zinc-400" />
          <span className="text-xs font-mono font-semibold text-zinc-600 dark:text-zinc-300 uppercase tracking-wider">{language || 'text'}</span>
        </div>
        
        <div className="flex items-center gap-1">
          {isHtml && (
            <>
              {activeTab === 'code' ? (
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-7 w-7 text-zinc-500 hover:text-zinc-700 hover:bg-zinc-200 dark:text-zinc-400 dark:hover:text-zinc-200 dark:hover:bg-zinc-800"
                  onClick={() => setActiveTab('preview')}
                  title="Run / Preview"
                >
                  <Play className="w-3.5 h-3.5" />
                </Button>
              ) : (
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-7 w-7 text-zinc-500 hover:text-zinc-700 hover:bg-zinc-200 dark:text-zinc-400 dark:hover:text-zinc-200 dark:hover:bg-zinc-800"
                  onClick={() => setActiveTab('code')}
                  title="Show Code"
                >
                  <Code className="w-3.5 h-3.5" />
                </Button>
              )}
            </>
          )}

          {activeTab === 'preview' && (
            <>
              <Button
                variant="ghost"
                size="icon"
                className="h-7 w-7 text-zinc-500 hover:text-zinc-700 hover:bg-zinc-200 dark:text-zinc-400 dark:hover:text-zinc-200 dark:hover:bg-zinc-800"
                onClick={toggleFullScreen}
                title="Full Screen"
              >
                <Maximize2 className="w-3.5 h-3.5" />
              </Button>
              <Button
                variant="ghost"
                size="icon"
                className="h-7 w-7 text-zinc-500 hover:text-zinc-700 hover:bg-zinc-200 dark:text-zinc-400 dark:hover:text-zinc-200 dark:hover:bg-zinc-800"
                onClick={openInNewWindow}
                title="Open in New Window"
              >
                <ExternalLink className="w-3.5 h-3.5" />
              </Button>
            </>
          )}
          
          <Button
            variant="ghost"
            size="icon"
            className="h-7 w-7 text-zinc-500 hover:text-zinc-700 hover:bg-zinc-200 dark:text-zinc-400 dark:hover:text-zinc-200 dark:hover:bg-zinc-800"
            onClick={handleCopy}
            title="Copy code"
          >
            {isCopied ? <Check className="w-3.5 h-3.5 text-emerald-500 dark:text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
          </Button>
        </div>
      </div>
      
      {activeTab === 'code' ? (
        <div className="p-4 overflow-x-auto">
          <pre className="text-sm leading-relaxed font-mono">
            <code className={`hljs language-${language} bg-transparent p-0 block`}>
              {children}
            </code>
          </pre>
        </div>
      ) : (
        <div className="bg-white h-[400px] w-full relative">
          <iframe
            ref={iframeRef}
            className="w-full h-full border-0 bg-white"
            sandbox="allow-scripts allow-same-origin allow-forms allow-popups"
          />
        </div>
      )}
    </div>
  );
}
