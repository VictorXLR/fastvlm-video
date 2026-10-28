export const GLASS_COLORS = {
  DEFAULT_BG: "rgba(0, 0, 0, 0.25)",
  SUCCESS_BG: "rgba(0, 50, 0, 0.25)",
  ERROR_BG: "rgba(50, 0, 0, 0.25)",
  BUTTON_BG: "rgba(59, 130, 246, 0.25)",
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

export const EMBEDDING = {
  MODEL_ID: "onnx-community/embeddinggemma-2-ONNX",
  // Task prefixes from the EmbeddingGemma 2 model card. Media inputs take no prefix.
  QUERY_PREFIX: "task: search result | query: ",
  DOCUMENT_PREFIX: "title: none | text: ",
  // Frames are downscaled before preprocessing; the image processor resizes to its own
  // soft-token budget anyway, so this only saves CPU work on large frames.
  MAX_FRAME_SIDE: 768,
  LABEL_DEBOUNCE: 500,
  MAX_RESULTS: 8,
} as const;

export const MATCH_LABELS = {
  defaults: [
    "a person smiling",
    "a person holding a phone",
    "a cup of coffee",
    "a dog or a cat",
    "an empty room",
    "a computer screen with code",
  ],
  placeholder: "One label per line, e.g. a person waving",
  fallbackMessage: "Waiting for first frame...",
} as const;
