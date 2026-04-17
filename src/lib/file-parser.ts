// 文件解析器：pdf / docx 依赖非常重（合计数百 KB 以上）
// 仅在真正调用时动态 import，避免拖累首屏

export async function parseFileToMarkdown(file: File): Promise<{ text?: string; error?: string }> {
  try {
    const extension = file.name.split('.').pop()?.toLowerCase();

    // 1. 文本类文件
    if (['txt', 'md', 'csv', 'json', 'js', 'ts', 'jsx', 'tsx', 'html', 'css', 'py', 'java', 'c', 'cpp', 'go', 'rs', 'rb', 'php', 'sh', 'yaml', 'yml', 'sql'].includes(extension || '')) {
      const text = await file.text();
      return { text: `\`\`\`${extension}\n${text}\n\`\`\`` };
    }

    // 2. Word 文档（docx）—— 动态加载 mammoth
    if (extension === 'docx') {
      const mammoth = (await import('mammoth')).default;
      const arrayBuffer = await file.arrayBuffer();
      const result = await mammoth.extractRawText({ arrayBuffer });
      return { text: result.value };
    }

    // 3. PDF 文件 —— 动态加载 pdfjs-dist
    if (extension === 'pdf') {
      const pdfjsLib = await import('pdfjs-dist');
      // worker 通过 import.meta.url 生成正确路径
      pdfjsLib.GlobalWorkerOptions.workerSrc = new URL(
        'pdfjs-dist/build/pdf.worker.mjs',
        import.meta.url
      ).toString();

      const arrayBuffer = await file.arrayBuffer();
      const loadingTask = pdfjsLib.getDocument({ data: arrayBuffer });
      const pdf = await loadingTask.promise;
      let fullText = '';
      for (let i = 1; i <= pdf.numPages; i++) {
        const page = await pdf.getPage(i);
        const textContent = await page.getTextContent();
        const pageText = textContent.items
          .map((item) => ('str' in item ? (item as { str: string }).str : ''))
          .join(' ');
        fullText += pageText + '\n\n';
      }
      return { text: fullText.trim() };
    }

    return { error: 'Unsupported file type for local markdown conversion.' };
  } catch (error: unknown) {
    const err = error as Error;
    return { error: err.message || 'Failed to parse file' };
  }
}
