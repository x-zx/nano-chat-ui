import mammoth from 'mammoth';
import * as pdfjsLib from 'pdfjs-dist';
import { TextItem } from 'pdfjs-dist/types/src/display/api';

pdfjsLib.GlobalWorkerOptions.workerSrc = new URL(
  'pdfjs-dist/build/pdf.worker.mjs',
  import.meta.url
).toString();

export async function parseFileToMarkdown(file: File): Promise<{ text?: string; error?: string }> {
  try {
    const extension = file.name.split('.').pop()?.toLowerCase();

    // 1. Text-based files
    if (['txt', 'md', 'csv', 'json', 'js', 'ts', 'jsx', 'tsx', 'html', 'css', 'py', 'java', 'c', 'cpp', 'go', 'rs', 'rb', 'php', 'sh', 'yaml', 'yml', 'sql'].includes(extension || '')) {
      const text = await file.text();
      return { text: `\`\`\`${extension}\n${text}\n\`\`\`` };
    }

    // 2. Word Documents (docx)
    if (extension === 'docx') {
      const arrayBuffer = await file.arrayBuffer();
      const result = await mammoth.extractRawText({ arrayBuffer });
      return { text: result.value };
    }

    // 3. PDF Files
    if (extension === 'pdf') {
      const arrayBuffer = await file.arrayBuffer();
      const loadingTask = pdfjsLib.getDocument({ data: arrayBuffer });
      const pdf = await loadingTask.promise;
      let fullText = '';
      for (let i = 1; i <= pdf.numPages; i++) {
        const page = await pdf.getPage(i);
        const textContent = await page.getTextContent();
        const pageText = textContent.items.map((item) => (item as TextItem).str).join(' ');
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
