# FastVLM first-caption experiment: FP16 vision encoder

This is a local A/B procedure, not a default change or a measured speedup.
Use a hardware-backed WebGPU browser. The app and model must start and
complete real generation in both variants before comparing their timings.

## Variants

Use two checkouts of app commit `dbb27432d9ce6ae0ffdc320fff77529e8ad070c5` and the
same [model revision](https://huggingface.co/onnx-community/FastVLM-0.5B-ONNX/tree/ca35eb9373f8a8761df0855fca19dea330f2407a/onnx).
Pin that model revision in both the processor and model loads for the local
test, or confirm the resolved revision from network requests. In B only,
change `vision_encoder: "q4"` to `vision_encoder: "fp16"` in the FastVLM
entry of `src/constants/models.ts`; leave embeddings and decoder alone.
Confirm the requested encoder filenames in the network log.

The listed encoder files are 505 MB (A) and 253 MB (B). The three listed
default weight files total about 1,094 MB and 842 MB, respectively. These
are file sizes, not measured transfer, latency, or memory. Check adapter
features (including `shader-f16`) and record actual session creation and
inference outcomes. A feature bit alone does not prove model compatibility.

## Measurement

1. Build both variants from the same lockfile and serve them the same way.
   Record browser, GPU, driver, browser acceleration status, and network
   conditions. Keep tracing, face tracking, and any profiling off.
2. Use the same short approved or synthetic clip. Start from a fixed
   decoded frame, not two independently playing videos. Confirm the first
   captured frame has the same dimensions and pixel digest in both
   variants in a separate validation pass. Use the default prompt and
   quick-report budget in both; keep greedy decoding and other settings
   unchanged.
3. For cold trials, use a fresh browser profile per trial with no site or
   model caches. Start measuring before selecting the model/source so
   early weight downloads are included. Alternate which variant goes
   first. For warm trials, reload after a successful run without clearing
   caches; label these separately from an in-session repeat.
4. Record transferred model bytes from network logs, `fastvlm:model-load`,
   `fastvlm:first-report`, and `fastvlm:first-inference-to-text`. Save
   individual runs and report counts, medians and spread. Record failures
   and missing measurements; do not omit slower or failed trials.
5. On a small fixed set of frames, compare final captions for important
   omissions or made-up details. Exact text matches are not required for
   this precision comparison. Do not recommend changing the default based
   on weight size alone.

This comparison changes model precision; it does not measure tracer
overhead or GPU kernel duration.
