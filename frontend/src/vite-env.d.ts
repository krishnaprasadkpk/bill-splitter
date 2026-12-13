/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** Base URL of the API. Leave unset to use the same origin (the dev server proxies `/api`). */
  readonly VITE_API_URL?: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}
