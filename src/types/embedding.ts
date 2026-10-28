export type AppMode = "caption" | "match";

export type EmbeddingDevice = "webgpu" | "wasm";

export interface LabelScore {
  label: string;
  score: number;
}

export type EmbeddingContextValue = {
  isLoaded: boolean;
  isLoading: boolean;
  error: string | null;
  device: EmbeddingDevice | null;
  loadModel: (onProgress?: (msg: string) => void) => Promise<void>;
  /** Embeds search queries (with the query prefix). Results are cached per query. */
  embedQueries: (queries: string[]) => Promise<Float32Array[]>;
  /** Embeds the current frame of a video into the shared text/image space. */
  embedFrame: (video: HTMLVideoElement) => Promise<Float32Array>;
};
