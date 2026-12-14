import React, { createContext, useState, useRef, useCallback } from "react";
import type {
  Processor,
  PreTrainedModel,
  Tensor,
} from "@huggingface/transformers";
import type { VLMContextValue } from "../types/vlm";
import { buildModelPrompt } from "../constants/models";
import type { ModelPreset } from "../constants/models";
import { getReportBudget } from "../utils/firstReport";

import type { FrameTracer } from "../utils/frameTrace";

const VLMContext = createContext<VLMContextValue | null>(null);

export { VLMContext };

export const VLMProvider: React.FC<React.PropsWithChildren<{ tracer?: FrameTracer }>> = ({
  children,
  tracer,
}) => {
  const [isLoaded, setIsLoaded] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [loadingStep, setLoadingStep] = useState("Starting WebGPU…");
  const [error, setError] = useState<string | null>(null);

  const loaded = useRef<{
    preset: ModelPreset;
    processor: Processor;
    model: PreTrainedModel;
    runtime: typeof import("@huggingface/transformers");
  } | null>(null);
  const loadPromiseRef = useRef<Promise<void> | null>(null);
  const inferenceLock = useRef(false);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const loadModel = useCallback(
    async (preset: ModelPreset) => {
      if (loaded.current?.preset.id === preset.id) return;

      if (loadPromiseRef.current) {
        return loadPromiseRef.current;
      }

      setIsLoading(true);
      setError(null);

      loadPromiseRef.current = Promise.resolve().then(async () => {
        try {
          if (!navigator.gpu) throw new Error("WebGPU is not available in this browser.");
          const runtime = await import("@huggingface/transformers");
          setLoadingStep("Loading model weights and image processor…");
          performance.mark("fastvlm:model-load-start");
          const [processorResult, modelResult] = await Promise.allSettled([
            runtime.AutoProcessor.from_pretrained(preset.id),
            runtime.AutoModelForImageTextToText.from_pretrained(
              preset.id,
              { device: "webgpu", ...(preset.dtype ? { dtype: preset.dtype } : {}) },
            ),
          ]);
          if (modelResult.status === "rejected") throw modelResult.reason;
          const model = modelResult.value;
          if (processorResult.status === "rejected" || !processorResult.value.tokenizer) {
            await model.dispose();
            throw processorResult.status === "rejected"
              ? processorResult.reason
              : new Error("The selected model does not provide a tokenizer.");
          }
          loaded.current = { preset, processor: processorResult.value, model, runtime };
          performance.measure("fastvlm:model-load", "fastvlm:model-load-start");
          setIsLoaded(true);
        } catch (e) {
          const errorMessage = e instanceof Error ? e.message : String(e);
          setError(errorMessage);
          console.error("Error loading model:", e);
          throw e;
        } finally {
          setIsLoading(false);
          loadPromiseRef.current = null;
        }
      });

      return loadPromiseRef.current;
    },
    [],
  );

  const runInference = useCallback(
    async (
      video: HTMLVideoElement,
      instruction: string,
      onTextUpdate?: (text: string) => void,
      quickReport = false,
    ): Promise<string> => {
      if (inferenceLock.current) {
        console.log("Inference already running, skipping frame");
        return ""; // Return empty string to signal a skip
      }
      inferenceLock.current = true;
      let trace: ReturnType<FrameTracer["startFrame"]> | undefined;
      let phase: { end(): void } | undefined;
      let outcome: "ok" | "error" = "error";

      try {
        if (!loaded.current) {
          throw new Error("Model/processor not loaded");
        }
        const { preset, processor, model, runtime } = loaded.current;

        trace = tracer?.startFrame(preset.id);
        phase = trace?.startPhase("capture");
        if (!canvasRef.current) {
          canvasRef.current = document.createElement("canvas");
        }
        const canvas = canvasRef.current;

        const { width, height, maxNewTokens } = getReportBudget(
          video.videoWidth, video.videoHeight, quickReport,
        );
        if (canvas.width !== width) canvas.width = width;
        if (canvas.height !== height) canvas.height = height;

        const ctx = canvas.getContext("2d", { willReadFrequently: true });
        if (!ctx) throw new Error("Could not get canvas context");

        ctx.drawImage(video, 0, 0, width, height);

        const frame = ctx.getImageData(0, 0, canvas.width, canvas.height);
        phase?.end();
        phase = trace?.startPhase("preprocess");
        const rawImg = new runtime.RawImage(frame.data, frame.width, frame.height, 4);
        const { messages, options } = buildModelPrompt(preset, instruction);
        const prompt = processor.apply_chat_template(messages, options);
        const inputs = await processor(rawImg, prompt, {
          add_special_tokens: false,
        });

        phase?.end();
        phase = trace?.startPhase("generate");
        let streamed = "";
        const streamer = new runtime.TextStreamer(processor.tokenizer!, {
          skip_prompt: true,
          skip_special_tokens: true,
          ...(trace ? {
            token_callback_function: (tokens: bigint[]) => {
              if (tokens.length) trace?.mark("firstToken");
            },
          } : {}),
          callback_function: (t: string) => {
            if (trace && t.trim()) trace.mark("firstText");
            streamed += t;
            onTextUpdate?.(streamed.trim());
          },
        });

        const outputs = (await model.generate({
          ...inputs,
          max_new_tokens: maxNewTokens,
          do_sample: false,
          streamer,
          repetition_penalty: 1.2,
        })) as Tensor;

        phase?.end();
        phase = trace?.startPhase("decode");
        const decoded = processor.batch_decode(
          outputs.slice(null, [inputs.input_ids.dims.at(-1), null]),
          {
            skip_special_tokens: true,
          },
        );
        const caption = decoded[0].trim();
        outcome = "ok";
        return caption;
      } finally {
        inferenceLock.current = false;
        phase?.end();
        trace?.end(outcome);
      }
    },
    [tracer],
  );

  return (
    <VLMContext.Provider
      value={{
        isLoaded,
        isLoading,
        loadingStep,
        error,
        loadModel,
        runInference,
      }}
    >
      {children}
    </VLMContext.Provider>
  );
};
