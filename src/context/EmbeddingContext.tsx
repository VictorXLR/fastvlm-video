import React, { createContext, useState, useRef, useCallback } from "react";
import {
  AutoConfig,
  AutoModel,
  AutoProcessor,
  RawImage,
} from "@huggingface/transformers";
import type {
  EmbeddingGemma2Processor,
  PreTrainedModel,
  Tensor,
} from "@huggingface/transformers";
import type {
  EmbeddingContextValue,
  EmbeddingDevice,
} from "../types/embedding";
import { EMBEDDING } from "../constants";

const EmbeddingContext = createContext<EmbeddingContextValue | null>(null);

export { EmbeddingContext };

/** Splits a [N, D] embedding tensor into one vector per row. */
function toRows(tensor: Tensor): Float32Array[] {
  const [rows, dim] = tensor.dims;
  const data = tensor.data as Float32Array;
  return Array.from({ length: rows }, (_, i) =>
    data.slice(i * dim, (i + 1) * dim),
  );
}

export const EmbeddingProvider: React.FC<React.PropsWithChildren> = ({
  children,
}) => {
  const [isLoaded, setIsLoaded] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [device, setDevice] = useState<EmbeddingDevice | null>(null);

  const processorRef = useRef<EmbeddingGemma2Processor | null>(null);
  const modelRef = useRef<PreTrainedModel | null>(null);
  const loadPromiseRef = useRef<Promise<void> | null>(null);
  const queryCacheRef = useRef(new Map<string, Float32Array>());
  // Serializes model calls: frame and query embeddings share the same ONNX sessions.
  const queueRef = useRef<Promise<unknown>>(Promise.resolve());
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const runExclusive = useCallback(<T,>(fn: () => Promise<T>): Promise<T> => {
    const run = queueRef.current.then(fn, fn);
    queueRef.current = run.catch(() => undefined);
    return run;
  }, []);

  const loadModel = useCallback(
    async (onProgress?: (msg: string) => void) => {
      if (isLoaded) {
        onProgress?.("Model already loaded!");
        return;
      }

      if (loadPromiseRef.current) {
        return loadPromiseRef.current;
      }

      setIsLoading(true);
      setError(null);

      loadPromiseRef.current = (async () => {
        try {
          // Embeddings are light enough to run on WASM when WebGPU is missing.
          // q4 is the WebGPU dtype from the model card; q8 is safer on WASM.
          const selectedDevice: EmbeddingDevice = navigator.gpu
            ? "webgpu"
            : "wasm";

          onProgress?.("Loading processor...");
          processorRef.current = (await AutoProcessor.from_pretrained(
            EMBEDDING.MODEL_ID,
          )) as EmbeddingGemma2Processor;

          onProgress?.("Processor loaded. Loading model...");
          // Only text and vision are used, so skip downloading the audio encoder.
          const config = await AutoConfig.from_pretrained(EMBEDDING.MODEL_ID);
          (config as unknown as { audio_config: unknown }).audio_config = null;
          modelRef.current = await AutoModel.from_pretrained(
            EMBEDDING.MODEL_ID,
            {
              config,
              device: selectedDevice,
              dtype: selectedDevice === "webgpu" ? "q4" : "q8",
            },
          );

          setDevice(selectedDevice);
          onProgress?.("Model loaded successfully!");
          setIsLoaded(true);
        } catch (e) {
          const errorMessage = e instanceof Error ? e.message : String(e);
          setError(errorMessage);
          console.error("Error loading embedding model:", e);
          throw e;
        } finally {
          setIsLoading(false);
          loadPromiseRef.current = null;
        }
      })();

      return loadPromiseRef.current;
    },
    [isLoaded],
  );

  const embedQueries = useCallback(
    async (queries: string[]): Promise<Float32Array[]> => {
      const cache = queryCacheRef.current;
      const missing = [...new Set(queries.filter((q) => !cache.has(q)))];

      if (missing.length > 0) {
        const vectors = await runExclusive(async () => {
          if (!processorRef.current || !modelRef.current) {
            throw new Error("Model/processor not loaded");
          }
          const inputs = await processorRef.current(
            missing.map((q) => EMBEDDING.QUERY_PREFIX + q),
          );
          const { sentence_embedding } = await modelRef.current(inputs);
          return toRows(sentence_embedding);
        });
        missing.forEach((q, i) => cache.set(q, vectors[i]));
      }

      return queries.map((q) => cache.get(q)!);
    },
    [runExclusive],
  );

  const embedFrame = useCallback(
    (video: HTMLVideoElement): Promise<Float32Array> =>
      runExclusive(async () => {
        if (!processorRef.current || !modelRef.current) {
          throw new Error("Model/processor not loaded");
        }

        if (!canvasRef.current) {
          canvasRef.current = document.createElement("canvas");
        }
        const canvas = canvasRef.current;

        const scale = Math.min(
          1,
          EMBEDDING.MAX_FRAME_SIDE /
            Math.max(video.videoWidth, video.videoHeight),
        );
        canvas.width = Math.round(video.videoWidth * scale);
        canvas.height = Math.round(video.videoHeight * scale);

        const ctx = canvas.getContext("2d", { willReadFrequently: true });
        if (!ctx) throw new Error("Could not get canvas context");

        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

        const frame = ctx.getImageData(0, 0, canvas.width, canvas.height);
        const rawImg = new RawImage(frame.data, frame.width, frame.height, 4);

        // No text: the processor inserts the image placeholder itself.
        const inputs = await processorRef.current(null, rawImg);
        const { sentence_embedding } = await modelRef.current(inputs);
        return toRows(sentence_embedding)[0];
      }),
    [runExclusive],
  );

  return (
    <EmbeddingContext.Provider
      value={{
        isLoaded,
        isLoading,
        error,
        device,
        loadModel,
        embedQueries,
        embedFrame,
      }}
    >
      {children}
    </EmbeddingContext.Provider>
  );
};
