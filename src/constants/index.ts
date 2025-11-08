export const GLASS_EFFECTS = {
  BASE_FREQUENCY: 0.008,
  NUM_OCTAVES: 2,
  SCALE: 77,
  COLORS: {
    DEFAULT_BG: "rgba(0, 0, 0, 0.25)",
    SUCCESS_BG: "rgba(0, 50, 0, 0.25)",
    ERROR_BG: "rgba(50, 0, 0, 0.25)",
    BUTTON_BG: "rgba(59, 130, 246, 0.25)",
    HIGHLIGHT: "rgba(255, 255, 255, 0.15)",
    TEXT: "#ffffff",
  },
} as const;

export const LAYOUT = {
  MARGINS: {
    DEFAULT: 20,
    BOTTOM: 20,
  },
  DIMENSIONS: {
    PROMPT_WIDTH: 420,
    CAPTION_WIDTH: 150,
    CAPTION_HEIGHT: 45,
  },
  TRANSITIONS: {
    SCALE_DURATION: 200,
    OPACITY_DURATION: 200,
    TRANSFORM_DURATION: 400,
  },
} as const;

export const TIMING = {
  FRAME_CAPTURE_DELAY: 50,
  VIDEO_RECOVERY_INTERVAL: 1000,
  RESIZE_DEBOUNCE: 50,
  SUGGESTION_DELAY: 50,
} as const;

const DEFAULT_PROMPT = "Describe what you see in one sentence.";
export const PROMPTS = {
  default: DEFAULT_PROMPT,
  placeholder: DEFAULT_PROMPT,

  suggestions: [
    DEFAULT_PROMPT,
    "What is the color of my shirt?",
    "Identify any text or written content visible.",
    "What emotions or actions are being portrayed?",
    "Name the object I am holding in my hand.",
  ],

  fallbackCaption: "Waiting for first caption...",
  processingMessage: "Starting analysis...",
} as const;

export const SAM_CONFIG = {
  MODEL_ID: "Xenova/slimsam-77-uniform",
  DEVICE: "webgpu" as const,
  MASK_THRESHOLD: 0.5,
  MAX_MASKS: 3,
  COLORS: {
    FOREGROUND_POINT: "#00ff00",
    BACKGROUND_POINT: "#ff0000",
    BOX: "#0080ff",
    MASK_OVERLAY: "rgba(0, 120, 255, 0.4)",
  },
  POINT_RADIUS: 5,
  BOX_LINE_WIDTH: 2,
} as const;

export const SAM_MESSAGES = {
  LOADING: "Loading SAM model...",
  READY: "SAM ready for segmentation",
  PROCESSING: "Generating masks...",
  ERROR: "Error during segmentation",
  NO_IMAGE: "Please upload or capture an image first",
  NO_PROMPTS: "Click on the image to add points or draw a box",
} as const;
