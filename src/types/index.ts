export type AppMode = "vlm" | "sam";

export type AppState = "selecting-mode" | "selecting-source" | "requesting-permission" | "welcome" | "loading" | "captioning" | "segmenting";

export type VideoSourceType = "webcam" | "file";

export interface VideoSource {
  type: VideoSourceType;
  stream?: MediaStream;
  file?: File;
}

export interface GlassEffectProps {
  baseFrequency?: number;
  numOctaves?: number;
  scale?: number;
  bgColor?: string;
  highlight?: string;
}

export interface WebcamPermissionError {
  type: "general" | "https" | "not-supported" | "permission";
  message: string;
  details: string;
}

export interface Position {
  x: number;
  y: number;
}

export interface Dimensions {
  width: number;
  height: number;
}

export type InitialPosition = "bottom-left" | "bottom-right" | Position;
