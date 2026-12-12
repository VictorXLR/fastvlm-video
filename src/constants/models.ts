import type { AutoModelForImageTextToText } from "@huggingface/transformers";

type ModelOptions = NonNullable<Parameters<typeof AutoModelForImageTextToText.from_pretrained>[1]>;

export type ModelPreset = {
  id: string;
  label: string;
  description: string;
  promptFormat: "fastvlm" | "structured";
  dtype?: ModelOptions["dtype"];
  disableThinking?: boolean;
};

export const MODEL_PRESETS: readonly ModelPreset[] = [
  {
    id: "onnx-community/FastVLM-0.5B-ONNX",
    label: "FastVLM 0.5B",
    description: "Original lightweight model. Start here for live captioning.",
    promptFormat: "fastvlm",
    dtype: { embed_tokens: "fp16", vision_encoder: "q4", decoder_model_merged: "q4" },
  },
  {
    id: "LiquidAI/LFM2.5-VL-450M-ONNX",
    label: "Liquid LFM2.5 VL 450M",
    description: "Compact alternative for live captioning.",
    promptFormat: "structured",
    dtype: { embed_tokens: "fp16", vision_encoder: "fp16", decoder_model_merged: "q4" },
  },
  {
    id: "onnx-community/LFM3-VL-2B-ONNX",
    label: "Liquid LFM3 VL 2B",
    description: "Larger model for more detailed frame questions. Needs more GPU memory.",
    promptFormat: "structured",
    dtype: { embed_tokens: "fp16", vision_encoder: "fp16", decoder_model_merged: "q4f16" },
    disableThinking: true,
  },
  {
    id: "mistralai/Ministral-3-3B-Instruct-2512-ONNX",
    label: "Ministral 3 3B Instruct",
    description: "Larger multilingual model. Needs more GPU memory.",
    promptFormat: "structured",
  },
];

export const DEFAULT_MODEL = MODEL_PRESETS[0];

export function getModelPreset(id: string): ModelPreset {
  return MODEL_PRESETS.find((model) => model.id === id) ?? DEFAULT_MODEL;
}

const CAPTION_PROMPT =
  "You are a helpful visual AI assistant. Respond concisely and accurately to the user's query in one sentence.";

export function buildModelPrompt(model: ModelPreset, instruction: string) {
  const messages =
    model.promptFormat === "fastvlm"
      ? [
          { role: "system", content: CAPTION_PROMPT },
          { role: "user", content: `<image>${instruction}` },
        ]
      : [
          {
            role: "user",
            content: [
              { type: "image" },
              { type: "text", text: `${CAPTION_PROMPT}\n\n${instruction}` },
            ],
          },
        ];
  const options = {
    add_generation_prompt: true as const,
    ...(model.disableThinking ? { enable_thinking: false } : {}),
  };
  return { messages, options };
}
