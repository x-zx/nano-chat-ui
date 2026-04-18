# Nano Chat UI

[English](./README.md) | [简体中文](./README.zh-CN.md)

Nano Chat UI is a lightweight, concise, and modern web-based AI chat interface. It provides a seamless experience for interacting with OpenAI-compatible APIs, featuring a minimalist UI, file attachment support, voice recognition, web search integration,image generation, and more.

![Screenshot](docs/images/screenshot.png)

## ✨ Features

- **Multi-Model Support**: Switch between different AI models easily.
- **Rich Markdown Rendering**: Support for GFM, code highlighting, and Mermaid diagrams.
- **File & Image Attachments**: Upload images or parse documents (PDF, Docx, TXT) to provide context to the AI.
- **Voice Recognition (STT)**: Use your browser's Web Speech API or OpenAI's Whisper API for voice input.
- **Web Search Integration**: Built-in support for real-time web search using the Tavily API to fetch up-to-date information.
- **Tool Calling Support**: Expandable AI tool calling capabilities for advanced interactions, including image generation.
- **Session Management**: Create, rename, delete, and pin chat sessions.
- **Internationalization**: Built-in support for multiple languages (i18n).
- **Themes**: Light, dark, and system theme support.
- **Persistent Storage**: Uses `localforage` for reliable local data persistence.
- **PWA Ready**: Installable as a Progressive Web App for a native-like experience.

## 🚀 Getting Started

### Prerequisites

- Node.js (v18 or later)
- npm or yarn

### Installation

1. Clone the repository:
   ```bash
   git clone https://github.com/your-username/nano-chat-ui.git
   cd nano-chat-ui
   ```

2. Install dependencies:
   ```bash
   npm install
   ```

3. Configure environment variables:
   Copy `.env.example` to `.env` and fill in your API keys and preferred defaults.
   ```bash
   cp .env.example .env
   ```

4. Start the development server:
   ```bash
   npm run dev
   ```

## 🛠️ Configuration

You can customize the application behavior using environment variables. Create a `.env` file in the root directory (you can use `.env.example` as a template).

### Environment Variables

| Variable | Description |
| :--- | :--- |
| `APP_NAME` | Application name, used for the page title |
| `DEFAULT_BASE_URL` | Default OpenAI-compatible API base URL |
| `DEFAULT_MODEL_NAME` | Default model name to be selected |
| `DEFAULT_MODELS` | Default list of available models, comma-separated |
| `DEFAULT_TASK_MODEL` | Model used for background tasks like title generation |
| `DEFAULT_SYSTEM_PROMPT` | Default system prompt |
| `DEFAULT_IMAGE_MODEL` | Default image generation model |

### Link Configuration

You can quickly configure the application by passing a Base64-encoded JSON string via the URL hash. This is particularly useful for sharing pre-configured environments with other users.

1. Create a JSON object with your desired settings (keys must match the internal setting names, e.g., `api_key`, `base_url`, `models`, `model`):
   ```json
   {
     "api_key": "sk-...",
     "base_url": "https://api.openai.com/v1",
     "models": "gpt-4o,gpt-4-turbo",
     "model": "gpt-4o"
   }
   ```
2. Encode the JSON string to Base64.
3. Append it to your application URL using the `#config=` prefix:
   ```text
   https://your-app-domain.com/#config=ey...
   ```

When a user opens this link, the configuration will be automatically imported and saved to their local settings.

## 📦 Tech Stack

- **Frontend**: [React 19](https://react.dev/), [TypeScript](https://www.typescriptlang.org/)
- **Build Tool**: [Vite](https://vitejs.dev/) & [Vite PWA](https://vite-pwa-org.netlify.app/)
- **Styling**: [Tailwind CSS](https://tailwindcss.com/), [Shadcn/UI](https://ui.shadcn.com/)
- **State Management**: [Zustand](https://github.com/pmndrs/zustand)
- **Persistence**: [localforage](https://github.com/localForage/localForage)
- **Document Parsing**: [pdfjs-dist](https://mozilla.github.io/pdf.js/), [mammoth](https://github.com/mwilliamson/mammoth.js)
- **Icons**: [Lucide React](https://lucide.dev/)
- **I18n**: [react-i18next](https://react.i18next.com/)
