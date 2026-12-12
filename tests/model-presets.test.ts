import assert from "node:assert/strict";
import test from "node:test";
import { buildModelPrompt, DEFAULT_MODEL, getModelPreset, MODEL_PRESETS } from "../src/constants/models.ts";

test("FastVLM remains the default with the original image prompt and Q4 settings", () => {
  assert.equal(DEFAULT_MODEL.id, "onnx-community/FastVLM-0.5B-ONNX");
  assert.equal(getModelPreset("not-a-model"), DEFAULT_MODEL);
  assert.deepEqual(DEFAULT_MODEL.dtype, {
    embed_tokens: "fp16",
    vision_encoder: "q4",
    decoder_model_merged: "q4",
  });

  const { messages, options } = buildModelPrompt(DEFAULT_MODEL, "Describe the scene.");
  assert.equal(messages[0].role, "system");
  assert.deepEqual(messages[1], { role: "user", content: "<image>Describe the scene." });
  assert.deepEqual(options, { add_generation_prompt: true });
});

for (const model of MODEL_PRESETS.filter(({ promptFormat }) => promptFormat === "structured")) {
  test(model.label + " receives exactly one structured image and the user's instruction", () => {
    assert.equal(getModelPreset(model.id), model);
    const { messages, options } = buildModelPrompt(model, "Describe the scene.");
    assert.equal(messages.length, 1);
    const { role, content } = messages[0];
    assert.equal(role, "user");
    assert.ok(Array.isArray(content));
    assert.deepEqual(content[0], { type: "image" });
    assert.equal(content.length, 2);
    assert.equal(content[1].type, "text");
    assert.match(content[1].text ?? "", /Describe the scene\.$/);
    assert.equal(options.add_generation_prompt, true);
    assert.equal(options.enable_thinking, model.id.includes("LFM3-") ? false : undefined);
  });
}

test("model IDs are unique and use only the intended dtype overrides", () => {
  const [fastvlm, lfm25, lfm3, ministral] = MODEL_PRESETS;
  assert.equal(new Set(MODEL_PRESETS.map(({ id }) => id)).size, MODEL_PRESETS.length);
  assert.equal(fastvlm.dtype && (fastvlm.dtype as Record<string, string>).decoder_model_merged, "q4");
  assert.deepEqual(lfm25.dtype, { embed_tokens: "fp16", vision_encoder: "fp16", decoder_model_merged: "q4" });
  assert.deepEqual(lfm3.dtype, { embed_tokens: "fp16", vision_encoder: "fp16", decoder_model_merged: "q4f16" });
  assert.equal(ministral.dtype, undefined);
});
