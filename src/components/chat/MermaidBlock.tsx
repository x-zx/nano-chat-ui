import React, { useEffect, useRef, useState } from 'react';
import { Maximize2, X, Copy, Check, Download, Code, Image as ImageIcon } from 'lucide-react';
import { Button } from '@/components/ui/button';

// 动态加载 mermaid（>1MB），仅在第一次渲染图表时下载
// 多个 MermaidBlock 共享同一个 promise，避免重复加载
type MermaidApi = typeof import('mermaid').default;
let mermaidPromise: Promise<MermaidApi> | null = null;
const loadMermaid = (): Promise<MermaidApi> => {
  if (!mermaidPromise) {
    mermaidPromise = import('mermaid').then((mod) => mod.default);
  }
  return mermaidPromise;
};

interface MermaidBlockProps {
  chart: string;
}

// 为每个 mermaid 图表生成唯一 ID
let mermaidIdCounter = 0;

export function MermaidBlock({ chart }: MermaidBlockProps) {
  const [svgCode, setSvgCode] = useState<string>('');
  const [hasError, setHasError] = useState<boolean>(false);
  const [showCode, setShowCode] = useState<boolean>(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [isCopied, setIsCopied] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const idRef = useRef(`mermaid-${Date.now()}-${mermaidIdCounter++}`);

  const renderChart = React.useCallback(async () => {
    try {
      const mermaid = await loadMermaid();
      mermaid.initialize({
        startOnLoad: false,
        theme: document.documentElement.classList.contains('dark') ? 'dark' : 'default',
        securityLevel: 'loose',
        fontFamily: 'inherit',
      });

      const currentRenderId = `${idRef.current}-${Date.now()}`;

      // 先 parse 捕获语法错误，避免 mermaid 向 DOM 注入错误节点
      await mermaid.parse(chart);

      const { svg } = await mermaid.render(currentRenderId, chart);
      setSvgCode(svg);
      setHasError(false);
    } catch {
      setHasError(true);
      // mermaid 可能留下临时错误节点（ID 形如 dmermaid-...），需要清理
      const errorNodes = document.querySelectorAll(`[id^="d${idRef.current}"]`);
      errorNodes.forEach(node => node.remove());
    }
  }, [chart]);

  useEffect(() => {
    renderChart();

    // 监听暗色模式切换
    const observer = new MutationObserver((mutations) => {
      mutations.forEach((mutation) => {
        if (mutation.attributeName === 'class') {
          renderChart();
        }
      });
    });

    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['class'],
    });

    return () => observer.disconnect();
  }, [renderChart]);

  const handleCopy = () => {
    navigator.clipboard.writeText(chart);
    setIsCopied(true);
    setTimeout(() => setIsCopied(false), 2000);
  };

  const handleDownload = () => {
    if (!svgCode) return;
    const blob = new Blob([svgCode], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `mermaid-${Date.now()}.svg`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const displayCode = showCode;

  return (
    <div className="my-6 rounded-xl overflow-hidden bg-zinc-50 dark:bg-[#0d1117] border border-zinc-200 dark:border-zinc-800 shadow-sm group">
      <div className="flex items-center justify-between px-4 py-2 bg-zinc-100 dark:bg-zinc-900/50 border-b border-zinc-200 dark:border-zinc-800">
        <div className="flex items-center gap-2">
          <span className="text-xs font-mono font-semibold text-zinc-600 dark:text-zinc-300 uppercase tracking-wider">
            Mermaid {hasError && !svgCode && <span className="text-zinc-400 dark:text-zinc-500 lowercase ml-1">(rendering...)</span>}
          </span>
        </div>
        
        <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
          <Button
            variant="ghost"
            size="icon"
            className="h-7 w-7 text-zinc-500 hover:text-zinc-700 hover:bg-zinc-200 dark:text-zinc-400 dark:hover:text-zinc-200 dark:hover:bg-zinc-800"
            onClick={() => setShowCode(!showCode)}
            title={showCode ? "Show Chart" : "Show Code"}
          >
            {showCode ? <ImageIcon className="w-3.5 h-3.5" /> : <Code className="w-3.5 h-3.5" />}
          </Button>

          <Button
            variant="ghost"
            size="icon"
            className="h-7 w-7 text-zinc-500 hover:text-zinc-700 hover:bg-zinc-200 dark:text-zinc-400 dark:hover:text-zinc-200 dark:hover:bg-zinc-800"
            onClick={handleCopy}
            title="Copy Code"
          >
            {isCopied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
          </Button>

          {!displayCode && (
            <Button
              variant="ghost"
              size="icon"
              className="h-7 w-7 text-zinc-500 hover:text-zinc-700 hover:bg-zinc-200 dark:text-zinc-400 dark:hover:text-zinc-200 dark:hover:bg-zinc-800"
              onClick={handleDownload}
              title="Download SVG"
            >
              <Download className="w-3.5 h-3.5" />
            </Button>
          )}

          {!displayCode && (
            <Button
              variant="ghost"
              size="icon"
              className="h-7 w-7 text-zinc-500 hover:text-zinc-700 hover:bg-zinc-200 dark:text-zinc-400 dark:hover:text-zinc-200 dark:hover:bg-zinc-800"
              onClick={() => setIsFullscreen(true)}
              title="Full Screen"
            >
              <Maximize2 className="w-3.5 h-3.5" />
            </Button>
          )}
        </div>
      </div>
      
      <div className="p-4 overflow-x-auto flex justify-center bg-white dark:bg-zinc-950/50" ref={containerRef}>
        {displayCode ? (
          <div className="w-full text-left">
            <pre className="text-sm font-mono text-zinc-800 dark:text-zinc-200 whitespace-pre-wrap p-4 overflow-auto bg-transparent">
              {chart}
            </pre>
          </div>
        ) : (
          <div dangerouslySetInnerHTML={{ __html: svgCode }} className="mermaid-render max-w-full" />
        )}
      </div>

      {isFullscreen && !displayCode && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-background/95 backdrop-blur-sm p-4 sm:p-8">
          <div className="absolute top-4 right-4 z-50">
            <Button
              variant="outline"
              size="icon"
              className="h-10 w-10 rounded-full shadow-md bg-background"
              onClick={() => setIsFullscreen(false)}
            >
              <X className="w-5 h-5" />
            </Button>
          </div>
          <div className="w-full h-full flex items-center justify-center overflow-auto bg-white dark:bg-zinc-950 rounded-xl border border-border shadow-2xl p-4 sm:p-8 relative">
            <div dangerouslySetInnerHTML={{ __html: svgCode }} className="mermaid-render scale-100 sm:scale-125 transform-gpu transition-transform max-w-full max-h-full" />
          </div>
        </div>
      )}
    </div>
  );
}
