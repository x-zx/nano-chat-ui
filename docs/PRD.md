# 产品需求文档 (PRD) - AI Chat Web UI

## 一、 产品定位与概述
一款**纯前端、轻量级、无后端的 AI 聊天 Web UI**。主打极致的响应速度与隐私安全（所有数据及配置保存在本地），支持 PWA 离线运行及跨平台安装，界面体验深度对标 ChatGPT 简约精致。

## 二、 核心功能需求 (Core Features)

### 1. 基础聊天与会话管理 (Session & Chat)
- **多会话管理**：支持新建、删除、重命名、置顶会话，历史记录按时间线（今天、昨天、过去7天等）进行分组。
- **上下文管理**：支持单条消息重新生成、编辑、复制、删除。
- **自定义配置**：支持配置自定义的 `api_key`、`base_url`（OpenAI 协议兼容接口）、模型选择（`model_name`）及系统提示词（`system_prompt`）。

### 2. 多模态输入与处理 (Input & Attachments)
- **语音输入**：支持在输入框通过麦克风录音，并使用 Web Speech API 或 Whisper 接口进行语音转文本（Speech-to-Text）。
- **附件解析**：
  - **图片上传**：支持图片上传与预览，转为 Base64 传递给支持 Vision 的大模型。
  - **文档转 Markdown**：支持纯前端解析 PDF (`pdf.js`)、Word (`mammoth.js`)、TXT/CSV 等文档，并在本地将其内容转换为 Markdown 文本后作为上下文发送。

### 3. 富文本与可视化渲染 (Rich Text & Visualizations)
- **Markdown 渲染**：支持 GFM 语法的 Markdown 渲染，包括表格、列表、数学公式（KaTeX/MathJax）。
- **代码高亮与预览**：代码块支持一键复制，支持 HTML/CSS/JS 代码块的前端直接预览（沙盒 iframe 渲染）。
- **流程图渲染**：支持解析 Mermaid 语法并实时渲染为可视化流程图。

## 三、 非功能与工程化需求 (Non-Functional Requirements)

### 1. 性能与架构
- **纯前端架构**：完全剥离后端依赖，静态化打包，支持秒开。
- **本地化存储**：聊天记录、配置信息等均使用 IndexedDB / LocalStorage 进行本地持久化，数据库字段设计遵循 `snake_case`（如 `session_id`, `message_content`, `created_at`）。
- **PWA 支持**：支持在桌面端和移动端作为应用安装（Add to Home Screen），支持离线缓存基础静态资源。

### 2. 部署与分发
- **开箱即部署**：良好的工程化结构，可无缝且零配置部署到 Cloudflare Pages、Vercel 或 Netlify。

## 四、 技术选型 (Tech Stack)

- **核心框架**：`React 18` + `TypeScript` + `Vite`
- **状态管理与存储**：`Zustand` + `localforage` (IndexedDB)
- **UI 框架与样式**：`Tailwind CSS` + `shadcn/ui` + `Framer Motion`
- **核心依赖库**：
  - Markdown 渲染：`react-markdown`, `remark-gfm`, `rehype-highlight`, `rehype-katex`
  - 流程图渲染：`mermaid`
  - 文档解析：`pdfjs-dist`, `mammoth`
  - PWA 插件：`vite-plugin-pwa`
