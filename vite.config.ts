import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import path from 'path'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
  // 只允许以 DEFAULT_ 开头的环境变量
  envPrefix: 'DEFAULT_',
  build: {
    // 将重型依赖拆分为独立 chunk，避免阻塞首屏
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (!id.includes('node_modules')) return;

          // mermaid 体积最大（>1MB），单独成 chunk 并通过动态 import 延迟加载
          if (id.includes('mermaid') || id.includes('dagre') || id.includes('d3-') || id.includes('cytoscape') || id.includes('khroma') || id.includes('@braintree')) {
            return 'vendor-mermaid';
          }
          // PDF / DOCX 解析器，只在上传文件时才需要
          if (id.includes('pdfjs-dist') || id.includes('mammoth')) {
            return 'vendor-docparser';
          }
          // Markdown 渲染 + 代码高亮
          if (id.includes('react-markdown') || id.includes('remark-') || id.includes('rehype-') || id.includes('highlight.js') || id.includes('hast-') || id.includes('mdast-') || id.includes('micromark') || id.includes('unist-') || id.includes('lowlight')) {
            return 'vendor-markdown';
          }
          // React 核心
          if (id.includes('/react/') || id.includes('/react-dom/') || id.includes('react-router')) {
            return 'vendor-react';
          }
          // Radix UI 组件库
          if (id.includes('@radix-ui') || id.includes('radix-ui')) {
            return 'vendor-radix';
          }
          // i18n
          if (id.includes('i18next') || id.includes('react-i18next')) {
            return 'vendor-i18n';
          }
          // 其他工具类（zustand、uuid、localforage 等）合并为一个小包
          return 'vendor-misc';
        },
      },
    },
  },
})
