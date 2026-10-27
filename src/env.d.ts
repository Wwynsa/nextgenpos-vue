/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** 后端接口前缀，默认 /api，由 vite.config.ts 的 proxy 转发到 http://localhost:8080 */
  readonly VITE_API_BASE_URL?: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}
