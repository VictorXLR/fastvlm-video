import React, { createContext, useState, useRef, useCallback } from "react";
import { AutoProcessor, AutoModel, RawImage } from "@huggingface/transformers";
import type { PreTrainedModel, Processor } from "@huggingface/transformers";
import type {
  SAMContextValue,
  SAMModelState,
  ImageSource,
  SAMPromptData,
  SAMResult,
  SAMConfig,
} from "../types/sam";
import { SAM_CONFIG } from "../constants";

const SAMContext = createContext<SAMContextValue | null>(null);

export { SAMContext };

export const SAMProvider: React.FC<React.PropsWithChildren> = ({ children }) => {
  const [modelState, setModelState] = useState<SAMModelState>("unloaded");
  const [error, setError] = useState<string | null>(null);

  const processorRef = useRef<Processor | null>(null);
  const modelRef = useRef<PreTrainedModel | null>(null);
  const loadPromiseRef = useRef<Promise<void> | null>(null);
  const imageEmbeddingRef = useRef<any | null>(null);
  const currentImageRef = useRef<string | null>(null);

  const [config] = useState<SAMConfig>({
    modelId: SAM_CONFIG.MODEL_ID,
    device: SAM_CONFIG.DEVICE,
    maskThreshold: SAM_CONFIG.MASK_THRESHOLD,
    maxMasks: SAM_CONFIG.MAX_MASKS,
  });

  const loadModel = useCallback(async () => {
    if (modelState === "ready") {
      return;
    }

    if (loadPromiseRef.current) {
      return loadPromiseRef.current;
    }

    setModelState("loading");
    setError(null);

    loadPromiseRef.current = (async () => {
      try {
        console.log("Loading SAM processor...");
        processorRef.current = await AutoProcessor.from_pretrained(config.modelId);

        console.log("Loading SAM model...");
        modelRef.current = await AutoModel.from_pretrained(config.modelId, {
          device: config.device,
        });

        console.log("SAM model loaded successfully!");
        setModelState("ready");
      } catch (e) {
        const errorMessage = e instanceof Error ? e.message : String(e);
        setError(errorMessage);
        setModelState("error");
        console.error("Error loading SAM model:", e);
        throw e;
      } finally {
        loadPromiseRef.current = null;
      }
    })();

    return loadPromiseRef.current;
  }, [modelState, config.modelId, config.device]);

  const unloadModel = useCallback(() => {
    processorRef.current = null;
    modelRef.current = null;
    imageEmbeddingRef.current = null;
    currentImageRef.current = null;
    setModelState("unloaded");
    setError(null);
  }, []);

  /**
   * Convert ImageSource to RawImage
   */
  const loadImage = useCallback(async (imageSource: ImageSource): Promise<RawImage> => {
    let imageData: string | Blob;

    if (typeof imageSource.data === "string") {
      imageData = imageSource.data;
    } else {
      imageData = imageSource.data;
    }

    // Load image using RawImage
    const rawImage = await RawImage.fromBlob(
      typeof imageData === "string" ? await (await fetch(imageData)).blob() : imageData,
    );

    return rawImage;
  }, []);

  /**
   * Generate image embeddings (cached for the same image)
   */
  const generateImageEmbedding = useCallback(
    async (image: RawImage, imageId: string) => {
      if (!processorRef.current || !modelRef.current) {
        throw new Error("Model not loaded");
      }

      // Check if we already have embeddings for this image
      if (currentImageRef.current === imageId && imageEmbeddingRef.current) {
        return imageEmbeddingRef.current;
      }

      // Generate new embeddings
      const inputs = await processorRef.current(image);
      const { image_embeddings, image_positional_embeddings } = await (modelRef.current as any).get_image_embeddings(
        inputs,
      );

      // Cache embeddings
      imageEmbeddingRef.current = { image_embeddings, image_positional_embeddings };
      currentImageRef.current = imageId;

      return imageEmbeddingRef.current;
    },
    [],
  );

  /**
   * Segment image with provided prompts (points or boxes)
   */
  const segment = useCallback(
    async (imageSource: ImageSource, prompts: SAMPromptData): Promise<SAMResult> => {
      const startTime = performance.now();

      if (!processorRef.current || !modelRef.current) {
        throw new Error("Model not loaded");
      }

      setModelState("processing");
      setError(null);

      try {
        // Load image
        const rawImage = await loadImage(imageSource);

        // Generate unique ID for this image
        const imageId =
          typeof imageSource.data === "string"
            ? imageSource.data
            : `blob-${imageSource.width}x${imageSource.height}`;

        // Get or generate image embeddings
        const { image_embeddings, image_positional_embeddings } = await generateImageEmbedding(rawImage, imageId);

        // Prepare prompt inputs
        const promptInputs: any = {};

        if (prompts.points && prompts.points.length > 0) {
          promptInputs.input_points = [prompts.points.map((p) => [p.x, p.y])];
          promptInputs.input_labels = [prompts.points.map((p) => p.label)];
        }

        if (prompts.boxes && prompts.boxes.length > 0) {
          promptInputs.input_boxes = [prompts.boxes.map((b) => [b.x1, b.y1, b.x2, b.y2])];
        }

        // Prepare decoder inputs
        const reshaped = await (processorRef.current as any).post_process_masks(
          await modelRef.current({
            ...image_embeddings,
            ...image_positional_embeddings,
            ...promptInputs,
          }),
          (processorRef.current as any).feature_extractor?.config?.original_sizes,
          (processorRef.current as any).feature_extractor?.config?.reshaped_input_sizes,
        );

        // Extract masks
        const masks: any[] = [];
        const { pred_masks, iou_scores } = reshaped;

        // Get top masks based on IoU scores
        const numMasks = Math.min(pred_masks.dims[1], config.maxMasks || 3);

        for (let i = 0; i < numMasks; i++) {
          const maskData = pred_masks[0][i];
          const score = iou_scores.data[i];

          if (score >= (config.maskThreshold || 0.5)) {
            masks.push({
              mask: maskData,
              score: score,
            });
          }
        }

        const inferenceTime = performance.now() - startTime;

        setModelState("ready");

        return {
          masks,
          inferenceTime,
        };
      } catch (e) {
        const errorMessage = e instanceof Error ? e.message : String(e);
        setError(errorMessage);
        setModelState("error");
        console.error("Error during segmentation:", e);
        throw e;
      }
    },
    [config.maxMasks, config.maskThreshold, loadImage, generateImageEmbedding],
  );

  /**
   * Auto-segment everything in the image (no prompts)
   */
  const autoSegment = useCallback(
    async (imageSource: ImageSource): Promise<SAMResult> => {
      const startTime = performance.now();

      if (!processorRef.current || !modelRef.current) {
        throw new Error("Model not loaded");
      }

      setModelState("processing");
      setError(null);

      try {
        // For auto-segmentation, we can use automatic point grid
        // Generate a grid of points across the image
        const gridSize = 32; // Points grid
        const points = [];
        const stepX = imageSource.width / gridSize;
        const stepY = imageSource.height / gridSize;

        for (let y = 0; y < gridSize; y++) {
          for (let x = 0; x < gridSize; x++) {
            points.push({
              x: Math.floor(x * stepX + stepX / 2),
              y: Math.floor(y * stepY + stepY / 2),
              label: 1 as const,
            });
          }
        }

        // Use segment with grid points
        const result = await segment(imageSource, { points });

        const inferenceTime = performance.now() - startTime;

        return {
          ...result,
          inferenceTime,
        };
      } catch (e) {
        const errorMessage = e instanceof Error ? e.message : String(e);
        setError(errorMessage);
        setModelState("error");
        console.error("Error during auto-segmentation:", e);
        throw e;
      }
    },
    [loadImage, segment],
  );

  const isReady = useCallback(() => modelState === "ready", [modelState]);
  const isProcessing = useCallback(() => modelState === "processing", [modelState]);

  return (
    <SAMContext.Provider
      value={{
        modelState,
        error,
        config,
        loadModel,
        unloadModel,
        segment,
        autoSegment,
        isReady,
        isProcessing,
      }}
    >
      {children}
    </SAMContext.Provider>
  );
};
