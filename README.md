---
title: FastVLM WebGPU
emoji: 🍎
colorFrom: blue
colorTo: green
sdk: static
pinned: false
app_build_command: npm run build
app_file: dist/index.html
short_description: Real-time video captioning powered by FastVLM
---

# FastVLM WebGPU

Real-time video captioning powered by Vision Language Models, running entirely in your browser with WebGPU acceleration.

## Overview

FastVLM WebGPU is a privacy-focused web application that brings AI-powered video captioning directly to your browser. Using FastVLM or one of the optional models below, it analyzes video frames from your webcam or uploaded videos and generates descriptive captions in real-time—all without sending any data to external servers.

## Features

- **🎥 Dual Video Input**: Support for both live webcam feeds and uploaded video files
- **⚡ Real-time Captioning**: Continuous frame analysis with streaming text output
- **🔒 100% Private**: All processing happens locally in your browser—no data leaves your device
- **🎨 Modern UI**: Elegant glass-morphism design with draggable components
- **✍️ Custom Prompts**: Personalize captions with your own instructions
- **🎬 Full Video Controls**: Play, pause, seek, and volume control for uploaded videos
- **📴 Offline Capable**: Works completely offline after initial model download
- **🚀 GPU Accelerated**: Leverages WebGPU for fast, efficient inference
- **♿ Accessible**: Built with ARIA labels and semantic HTML

## Technologies

- **React 19** with TypeScript for type-safe UI development
- **WebGPU** for GPU-accelerated model inference
- **@huggingface/transformers** for running ML models in the browser
- **Tailwind CSS 4** for modern, responsive styling
- **Vite 7** for lightning-fast development and optimized builds
- **ONNX Runtime** with quantized model weights (Q4) for efficient inference

## Getting Started

### Prerequisites

- Node.js 22.18+ (for build and tests) or Bun for development/build
- A modern browser with WebGPU support (Chrome 113+, Edge 113+, or Opera 99+)

### Installation

```bash
# Clone the repository
git clone <your-repo-url>
cd fastvlm-webgpu

# Install dependencies (using Bun)
bun install

# Or using npm
npm install
```

### Development

```bash
# Start the development server
bun dev

# Or using npm
npm run dev
```

Open [http://localhost:5173](http://localhost:5173) in your browser.

### Building for Production

```bash
# Build the project
bun run build

# Preview the production build
bun run preview
```

## Usage

1. **Choose a Captioning Model**: Use the picker on the welcome screen, then click Start.
2. **Choose Your Video Source**: Select either webcam or upload a video file
3. **Grant Permissions**: Allow webcam access if using live video
4. **Wait for Model Loading**: The selected model will download and initialize (first time only)
5. **Start Captioning**: Click "Start Captioning" to begin real-time analysis
6. **Customize Prompts**: Enter custom instructions in the prompt box to guide the AI
7. **View Live Captions**: Watch as captions stream in real-time based on the video content

## How It Works

FastVLM WebGPU uses WebGPU-compatible vision-language models for browser inference:

1. **Frame Capture**: Extracts frames from video at 50ms intervals using HTML5 Canvas API
2. **Vision Encoding**: Processes each frame through the selected model's vision encoder
3. **Language Generation**: Generates captions using the decoder with custom prompts
4. **Streaming Output**: Displays tokens as they're generated for real-time feedback

The entire pipeline runs client-side using WebGPU for hardware acceleration, ensuring privacy and enabling offline usage.

## Model Details

| Model | Use |
| --- | --- |
| [FastVLM 0.5B](https://huggingface.co/onnx-community/FastVLM-0.5B-ONNX) | Original, lightweight default for live captioning |
| [Liquid LFM2.5 VL 450M](https://huggingface.co/LiquidAI/LFM2.5-VL-450M-ONNX) | Compact alternative |
| [Liquid LFM3 VL 2B](https://huggingface.co/onnx-community/LFM3-VL-2B-ONNX) | Larger frame-understanding alternative; thinking disabled for captioning |
| [Ministral 3 3B Instruct](https://huggingface.co/mistralai/Ministral-3-3B-Instruct-2512-ONNX) | Larger multilingual alternative |

Only the selected ONNX model is loaded. Its first download can be large, and the larger models require more GPU memory. Reload the app to pick a different model. Inference stays in the browser, and all models receive individual frames, not the whole video or its audio.

### First-report latency

Model loading starts when you click **Start**, while you choose a camera or an upload. The first default caption uses a frame capped at 640 pixels on its longest edge and a 64-token budget. Custom prompts and subsequent captions keep their original frame size and token budget.

To diagnose a slow first run, inspect the local Performance timeline for `fastvlm:model-load`, `fastvlm:first-inference-to-text`, and `fastvlm:first-report-complete` (measured from source selection). Compare a cold run with a repeat run; the first visit may still need to download the weights. No timings are uploaded.

Run the preset and prompt checks with npm test.

## Browser Compatibility

| Browser | Version | Status |
|---------|---------|--------|
| Chrome | 113+ | ✅ Supported |
| Edge | 113+ | ✅ Supported |
| Opera | 99+ | ✅ Supported |
| Firefox | - | ❌ WebGPU in development |
| Safari | - | ❌ WebGPU in development |

## Project Structure

```
fastvlm-webgpu/
├── src/
│   ├── components/         # React UI components
│   │   ├── CaptioningView.tsx
│   │   ├── PromptInput.tsx
│   │   ├── LiveCaption.tsx
│   │   └── ...
│   ├── context/           # VLM model context and hooks
│   │   └── VLMContext.tsx
│   ├── types/             # TypeScript type definitions
│   ├── constants/         # App constants and configurations
│   └── App.tsx            # Root application component
├── package.json
├── vite.config.ts
└── tsconfig.json
```

## Credits

This project is an improved version of the original [FastVLM WebGPU demo by Apple](https://huggingface.co/spaces/apple/fastvlm-webgpu), with enhancements including:

- Enhanced UI/UX with glass-morphism design
- Draggable interface components
- Support for both webcam and file upload
- Improved prompt management with suggestions
- Better error handling and loading states
- Full video playback controls
- Accessibility improvements

## License

This project maintains the same license as the original Apple FastVLM WebGPU demo. Please refer to the original repository for license details.

## Acknowledgments

- Original FastVLM WebGPU implementation by Apple
- [Hugging Face Transformers.js](https://huggingface.co/docs/transformers.js) team for the browser ML framework
- FastVLM model researchers and contributors

### Inspecting one captioned frame

Open the app with `?xray=1` to show the latest frame's capture, preprocessing,
generation, decode and total host elapsed times. First generated token and first
streamed text are separate: a tokenizer can buffer text after a token arrives.
Missing callbacks show as unavailable. This is app-level coverage, not WebGPU
kernel timing; normal captioning does not enable the recorder or add GPU fences.
An external recorder can implement the `FrameTracer` interface and pass it to
`VLMProvider`.
