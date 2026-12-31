/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** Optional newsletter endpoint. When unset, the form falls back to a pre-filled email. */
  readonly VITE_NEWSLETTER_ENDPOINT?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
