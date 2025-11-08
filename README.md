---
title: FastVLM WebGPU + SAM
emoji: 🍎
colorFrom: blue
colorTo: green
sdk: static
pinned: false
app_build_command: npm run build
app_file: dist/index.html
short_description: Real-time video captioning and image segmentation powered by AI
---

# FastVLM WebGPU + SAM

AI-powered video captioning and image segmentation, running entirely in your browser with WebGPU acceleration.

## Overview

FastVLM WebGPU + SAM is a privacy-focused web application that combines two powerful AI capabilities directly in your browser:

1. **Video Captioning (VLM)**: Using the lightweight FastVLM-0.5B model, it analyzes video frames from your webcam or uploaded videos and generates descriptive captions in real-time.

2. **Image Segmentation (SAM)**: Using the SlimSAM-77 model, it performs precise object segmentation on images with point or box prompts, enabling you to isolate and identify objects.

All processing happens locally—no data is ever sent to external servers.

## Features

### Video Captioning (VLM Mode)
- **🎥 Dual Video Input**: Support for both live webcam feeds and uploaded video files
- **⚡ Real-time Captioning**: Continuous frame analysis with streaming text output
- **✍️ Custom Prompts**: Personalize captions with your own instructions
- **🎬 Full Video Controls**: Play, pause, seek, and volume control for uploaded videos

### Image Segmentation (SAM Mode)
- **🖱️ Interactive Prompting**: Click to add foreground/background points or draw bounding boxes
- **🎯 Precise Segmentation**: High-quality object masks using SlimSAM-77
- **📸 Flexible Input**: Upload images or capture frames from video
- **🎭 Multiple Masks**: Generate up to 3 segmentation masks per inference
- **👁️ Visual Feedback**: Real-time mask overlay with adjustable opacity

### General Features
- **🔒 100% Private**: All processing happens locally in your browser—no data leaves your device
- **🎨 Modern UI**: Elegant glass-morphism design with draggable components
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

- Node.js 18+ or Bun runtime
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

### Video Captioning Mode (VLM)

1. **Select VLM Mode**: Choose "Video Captioning (VLM)" from the mode selector
2. **Choose Your Video Source**: Select either webcam or upload a video file
3. **Grant Permissions**: Allow webcam access if using live video
4. **Wait for Model Loading**: The FastVLM model will download and initialize (first time only)
5. **Start Captioning**: Click "Start Captioning" to begin real-time analysis
6. **Customize Prompts**: Enter custom instructions in the prompt box to guide the AI
7. **View Live Captions**: Watch as captions stream in real-time based on the video content

### Image Segmentation Mode (SAM)

1. **Select SAM Mode**: Choose "Image Segmentation (SAM)" from the mode selector
2. **Wait for Model Loading**: The SlimSAM model will download and initialize (first time only)
3. **Upload or Capture Image**: Either upload an image file or capture a frame from video
4. **Add Prompts**:
   - Click **"Add Point (+)"** and click on the object to segment (foreground points in green)
   - Click **"Remove Point (-)"** and click on areas to exclude (background points in red)
   - Click **"Draw Box"** and drag to draw a bounding box around the object
5. **Generate Masks**: Click "Generate Masks" to perform segmentation
6. **View Results**: See the segmentation masks overlaid on the image in blue
7. **Adjust**: Add more points or boxes and regenerate for better results

## How It Works

### Video Captioning (VLM)

FastVLM WebGPU uses a lightweight Vision Language Model (FastVLM-0.5B) optimized for browser inference:

1. **Frame Capture**: Extracts frames from video at 50ms intervals using HTML5 Canvas API
2. **Vision Encoding**: Processes frames through the vision encoder (Q4 quantized)
3. **Language Generation**: Generates captions using the decoder with custom prompts
4. **Streaming Output**: Displays tokens as they're generated for real-time feedback

### Image Segmentation (SAM)

SlimSAM provides efficient object segmentation with interactive prompts:

1. **Image Loading**: Loads image from file upload or video frame capture
2. **Image Encoding**: Generates image embeddings using the vision encoder (cached for reuse)
3. **Prompt Processing**: Converts point/box prompts into model inputs
4. **Mask Generation**: Decoder generates segmentation masks based on prompts
5. **Post-processing**: Filters and displays top-quality masks with IoU scores
6. **Visualization**: Overlays masks on the original image with transparency

Both pipelines run entirely client-side using WebGPU for hardware acceleration, ensuring privacy and enabling offline usage.

## Model Details

### FastVLM (Video Captioning)
- **Model**: FastVLM-0.5B (ONNX format)
- **Hub**: `onnx-community/FastVLM-0.5B-ONNX`
- **Parameters**: 500 million
- **Quantization**: 4-bit (Q4) for decoder and vision encoder, fp16 for embeddings
- **Max Tokens**: 512 tokens per inference
- **Format**: ONNX Runtime Web with WebGPU backend

### SlimSAM (Image Segmentation)
- **Model**: SlimSAM-77-uniform (ONNX format)
- **Hub**: `Xenova/slimsam-77-uniform`
- **Parameters**: ~5.5 million (100x compression from original SAM)
- **Input**: Images + point/box prompts
- **Output**: High-quality segmentation masks with IoU scores
- **Format**: ONNX Runtime Web with WebGPU backend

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
│   ├── components/              # React UI components
│   │   ├── ModeSelector.tsx     # Mode selection screen
│   │   ├── CaptioningView.tsx   # VLM captioning interface
│   │   ├── SAMView.tsx          # SAM segmentation interface
│   │   ├── SAMCanvas.tsx        # SAM canvas for image/mask display
│   │   ├── SAMControls.tsx      # SAM interaction controls
│   │   ├── PromptInput.tsx
│   │   ├── LiveCaption.tsx
│   │   └── ...
│   ├── context/                 # Model contexts and hooks
│   │   ├── VLMContext.tsx       # FastVLM model management
│   │   ├── SAMContext.tsx       # SlimSAM model management
│   │   ├── useVLMContext.ts
│   │   └── useSAMContext.ts
│   ├── types/                   # TypeScript type definitions
│   │   ├── index.ts             # General app types
│   │   ├── vlm.ts               # VLM-specific types
│   │   └── sam.ts               # SAM-specific types
│   ├── constants/               # App constants and configurations
│   └── App.tsx                  # Root application component
├── package.json
├── vite.config.ts
└── tsconfig.json
```

## Credits

This project is an improved version of the original [FastVLM WebGPU demo by Apple](https://huggingface.co/spaces/apple/fastvlm-webgpu), with enhancements including:

- **SAM Integration**: Added complete Segment Anything Model support for image segmentation
- **Dual Mode Architecture**: Clean separation between VLM and SAM modes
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
- Meta AI for the original Segment Anything Model (SAM)
- SlimSAM researchers for the efficient SAM compression method
- Xenova for ONNX model conversions and browser optimizations
