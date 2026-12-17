/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_MUSIC_API_URL?: string;
  readonly VITE_AUDIO_BEAT_HISTORY_TOKEN?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
