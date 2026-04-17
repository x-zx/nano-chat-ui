# Nano Chat UI

[English](./README.md) | [简体中文](./README.zh-CN.md)

Nano Chat UI 是一款轻量、简洁且现代的基于 Web 的 AI 聊天界面。它为您提供与兼容 OpenAI 格式 API 交互的无缝体验，具有极简的 UI 设计，支持文件附件、语音识别、网络搜索、图像生成等功能。

![Screenshot](docs/images/screenshot.png)

## ✨ 特性

- **多模型支持**: 轻松在不同的 AI 模型之间切换。
- **丰富的 Markdown 渲染**: 支持 GFM、代码高亮以及 Mermaid 图表。
- **文件与图片附件**: 上传图片或解析文档 (PDF, Docx, TXT) 为 AI 提供上下文。
- **语音识别 (STT)**: 使用浏览器的 Web Speech API 或 OpenAI 的 Whisper API 进行语音输入。
- **网络搜索集成**: 内置支持使用 Tavily API 进行实时网络搜索以获取最新信息。
- **工具调用支持**: 可扩展的 AI 工具调用能力以实现高级交互，包括图像生成。
- **会话管理**: 创建、重命名、删除及置顶聊天会话。
- **国际化**: 内置支持多语言 (i18n)。
- **主题**: 支持浅色、深色及系统主题。
- **持久化存储**: 使用 `localforage` 实现可靠的本地数据持久化。
- **PWA 支持**: 可作为渐进式 Web 应用 (PWA) 安装，获得类似原生应用的体验。

## 🚀 快速开始

### 前置要求

- Node.js (v18 或更高版本)
- npm 或 yarn

### 安装步骤

1. 克隆仓库:
   ```bash
   git clone https://github.com/your-username/nano-chat-ui.git
   cd nano-chat-ui
   ```

2. 安装依赖:
   ```bash
   npm install
   ```

3. 配置环境变量:
   复制 `.env.example` 为 `.env` 并填入您的 API Key 和首选默认配置。
   ```bash
   cp .env.example .env
   ```

4. 启动开发服务器:
   ```bash
   npm run dev
   ```

## 🛠️ 配置

您可以使用环境变量来自定义应用程序的行为。在根目录创建一个 `.env` 文件（您可以使用 `.env.example` 作为模板）。

### 环境变量

| 变量 | 描述 |
| :--- | :--- |
| `APP_NAME` | 应用程序名称，用于页面标题 |
| `DEFAULT_BASE_URL` | 默认的 OpenAI 兼容 API 基础 URL |
| `DEFAULT_MODEL_NAME` | 默认选中的模型名称 |
| `DEFAULT_MODELS` | 默认可用模型列表，用逗号分隔 |
| `DEFAULT_TASK_MODEL` | 用于标题生成等后台任务的模型 |
| `DEFAULT_SYSTEM_PROMPT` | 默认系统提示词 (System Prompt) |
| `DEFAULT_IMAGE_MODEL` | 默认图像生成模型 |

## 📦 技术栈

- **前端框架**: [React 19](https://react.dev/), [TypeScript](https://www.typescriptlang.org/)
- **构建工具**: [Vite](https://vitejs.dev/) & [Vite PWA](https://vite-pwa-org.netlify.app/)
- **样式**: [Tailwind CSS](https://tailwindcss.com/), [Shadcn/UI](https://ui.shadcn.com/)
- **状态管理**: [Zustand](https://github.com/pmndrs/zustand)
- **数据持久化**: [localforage](https://github.com/localForage/localForage)
- **文档解析**: [pdfjs-dist](https://mozilla.github.io/pdf.js/), [mammoth](https://github.com/mwilliamson/mammoth.js)
- **图标**: [Lucide React](https://lucide.dev/)
- **国际化**: [react-i18next](https://react.i18next.com/)
