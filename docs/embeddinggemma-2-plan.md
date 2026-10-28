# EmbeddingGemma 2 in the browser: plan

## What EmbeddingGemma 2 is (and isn't)

[EmbeddingGemma 2](https://huggingface.co/google/embeddinggemma-2) (released Oct 2026, Apache 2.0) maps text, code,
images, video and audio into one 768-dim, L2-normalized vector space. It is built on Gemma 4: a ~270M text backbone
plus optional vision (~170M) and audio (~300M) encoders, with an 8K-token context.

It is an **embedding** model: it does not generate text, so it cannot replace FastVLM's captions. What it adds is
**matching and search** — "which of these labels fits this frame?", "find the moment in this video where a dog
appears", "group similar scenes" — all running locally.

## Runtime: Transformers.js 4.3.1

Transformers.js added EmbeddingGemma 2 in 4.3.1, using the ONNX export at
[`onnx-community/embeddinggemma-2-ONNX`](https://huggingface.co/onnx-community/embeddinggemma-2-ONNX).

- `AutoProcessor` → `EmbeddingGemma2Processor`, called as `processor(text, images, audio, videos)`. With `text = null`
  it inserts the media placeholders itself.
- `AutoModel` → `EmbeddingGemma2Model`; its output's `sentence_embedding` is mean-pooled and L2-normalized, so
  similarity is a dot product.
- ONNX sessions: `model` (text encoder), `vision_encoder` (images and video frames), and `audio_encoder`. An encoder is
  only downloaded when its config is present, so setting `config.audio_config = null` skips the audio weights.
- Task prefixes: queries `task: search result | query: …`, documents `title: none | text: …`, media has no prefix.
- dtype: the model card uses `q4` on WebGPU. The earlier EmbeddingGemma did not support fp16 activations, so we avoid
  fp16 and use `q8` on the WASM fallback.

## Phase 1: live label matching (done in this branch)

- `src/context/EmbeddingContext.tsx`: loads the model (WebGPU with q4, WASM with q8 as a fallback, no audio encoder),
  serializes model calls, and exposes `embedQueries` (cached per label) and `embedFrame` (downscales to 768px first).
- `src/components/MatchingView.tsx`: a loop that embeds the current frame and ranks the user's labels by cosine
  similarity, alongside `LabelInput` and `MatchResults`.
- A Caption / Match toggle on the source screen. FastVLM captioning is unchanged.
- `@huggingface/transformers` bumped from 4.0.1 to 4.3.1 (FastVLM still type-checks against it).

**Still to verify on a real WebGPU browser:** download size and load time, frame latency, whether q4 vision output
matches fp32 closely enough, and how well the raw scores separate labels.

## Phase 2: searchable video index (uploaded files)

1. On upload, sample frames at ~1 fps (or use `load_video(file, { fps: 1 })`), embed each frame, and keep
   `{ timestamp, vector }` in memory.
2. A search box embeds the query (query prefix) and ranks the timestamps by similarity; clicking a result seeks the video.
3. Show a similarity timeline on the seek bar, as a heat strip, for the current query.
4. Persist the index in IndexedDB keyed by file hash, so re-opening a video skips re-embedding.

## Phase 3: clip-level and multimodal embeddings

- Keep a rolling buffer of the last N webcam frames and embed them as a `RawVideo` clip through the processor's video
  path (`max_frames` defaults to 32). This captures motion and actions that single frames miss.
- Optionally load the audio encoder and embed the mic or video audio (16 kHz mono) in the same space, so a text query
  can find sounds too.
- Matryoshka truncation (e.g. 256 or 128 dims) for smaller stored indexes, once the supported sizes are confirmed on
  the model card.

## Phase 4: performance and UX

- Move inference into a Web Worker (with `OffscreenCanvas` / `ImageBitmap` transfer) so the UI never blocks; this
  applies to FastVLM too.
- Report real download progress via `progress_callback` instead of fixed percentages.
- Code-split each model path with dynamic `import()` so the Caption and Match modes only load what they use.
- Add score smoothing (an exponential moving average per label) and an optional threshold to show "no match".
- Decide whether to rebrand the app (title, README, Space metadata) if Match becomes the main feature.

## Open questions

- Should FastVLM stay, or should the app become EmbeddingGemma-only? Keeping both is the current default.
- Is the target audience webcam (live matching) or uploaded videos (search)? That decides whether Phase 2 or 3 is next.
