# X Chat

X Chat is a modern, feature-rich web-based AI chat interface built with React, TypeScript, and Vite. It provides a seamless experience for interacting with OpenAI-compatible APIs, featuring a clean UI, file attachment support, voice recognition, and more.

## ✨ Features

- **Multi-Model Support**: Switch between different AI models easily.
- **Rich Markdown Rendering**: Support for GFM, code highlighting, and Mermaid diagrams.
- **File & Image Attachments**: Upload images or documents (PDF, Docx, TXT) to provide context to the AI.
- **Voice Recognition (STT)**: Use your browser's Web Speech API or OpenAI's Whisper API for voice input.
- **Session Management**: Create, rename, delete, and pin chat sessions.
- **Internationalization**: Support for English and Chinese.
- **Themes**: Light, dark, and system theme support.
- **Persistent Storage**: Uses `localforage` for reliable local data persistence.

## 🚀 Getting Started

### Prerequisites

- Node.js (v18 or later)
- npm or yarn

### Installation

1. Clone the repository:
   ```bash
   git clone https://github.com/your-username/x-chat.git
   cd x-chat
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

You can customize the application behavior using environment variables. See `.env.example` for details on available options like `DEFAULT_BASE_URL`, `DEFAULT_MODEL_NAME`, and `DEFAULT_SYSTEM_PROMPT`.

## 📦 Tech Stack

- **Frontend**: [React](https://reactjs.org/), [TypeScript](https://www.typescriptlang.org/)
- **Build Tool**: [Vite](https://vitejs.dev/)
- **Styling**: [Tailwind CSS](https://tailwindcss.com/), [Shadcn/UI](https://ui.shadcn.com/)
- **State Management**: [Zustand](https://github.com/pmndrs/zustand)
- **Persistence**: [localforage](https://github.com/localForage/localForage)
- **Icons**: [Lucide React](https://lucide.dev/)
- **I18n**: [react-i18next](https://react.i18next.com/)

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.
