/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly APP_NAME?: string
  readonly DEFAULT_BASE_URL?: string
  readonly DEFAULT_MODELS?: string
  readonly DEFAULT_MODEL_NAME?: string
  readonly DEFAULT_TASK_MODEL?: string
  readonly DEFAULT_SYSTEM_PROMPT?: string
  // more env variables...
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}