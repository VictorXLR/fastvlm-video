/**
 * SAM (Segment Anything Model) Type Definitions
 */

import { RawImage } from "@huggingface/transformers";

/**
 * Types of prompts supported by SAM
 */
export type PromptType = "point" | "box" | "auto";

/**
 * Point prompt with label (1 = foreground, 0 = background)
 */
export interface PointPrompt {
  x: number;
  y: number;
  label: 1 | 0;
}

/**
 * Box prompt defined by two corners
 */
export interface BoxPrompt {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
}

/**
 * Combined prompt data for SAM inference
 */
export interface SAMPromptData {
  points?: PointPrompt[];
  boxes?: BoxPrompt[];
}

/**
 * Segmentation mask result from SAM
 */
export interface SegmentationMask {
  mask: RawImage;
  score: number;
  bbox?: [number, number, number, number]; // [x1, y1, x2, y2]
}

/**
 * SAM inference result
 */
export interface SAMResult {
  masks: SegmentationMask[];
  inferenceTime: number;
}

/**
 * SAM model state
 */
export type SAMModelState = "unloaded" | "loading" | "ready" | "processing" | "error";

/**
 * SAM interaction mode
 */
export type SAMInteractionMode = "add-foreground" | "add-background" | "draw-box" | "view";

/**
 * Image source for SAM processing
 */
export interface ImageSource {
  type: "upload" | "webcam" | "video-frame";
  data: string | Blob | File; // Data URL, Blob, or File object
  width: number;
  height: number;
}

/**
 * SAM configuration options
 */
export interface SAMConfig {
  modelId: string;
  device: "webgpu" | "wasm";
  maskThreshold?: number;
  maxMasks?: number;
}

/**
 * SAM Context value type
 */
export interface SAMContextValue {
  modelState: SAMModelState;
  error: string | null;
  config: SAMConfig;

  // Model operations
  loadModel: () => Promise<void>;
  unloadModel: () => void;

  // Inference
  segment: (image: ImageSource, prompts: SAMPromptData) => Promise<SAMResult>;
  autoSegment: (image: ImageSource) => Promise<SAMResult>;

  // State management
  isReady: () => boolean;
  isProcessing: () => boolean;
}
