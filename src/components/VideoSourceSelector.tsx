import { useRef, useState } from "react";
import GlassContainer from "./GlassContainer";
import GlassButton from "./GlassButton";
import { GLASS_COLORS } from "../constants";
import type { AppMode } from "../types/embedding";

const MODES: { value: AppMode; label: string; description: string }[] = [
  { value: "caption", label: "Caption", description: "FastVLM-0.5B describes each frame" },
  { value: "match", label: "Match", description: "EmbeddingGemma 2 ranks frames against your labels" },
];

interface VideoSourceSelectorProps {
  mode: AppMode;
  onModeChange: (mode: AppMode) => void;
  onWebcamSelected: () => void;
  onVideoFileSelected: (file: File) => void;
}

export default function VideoSourceSelector({
  mode,
  onModeChange,
  onWebcamSelected,
  onVideoFileSelected,
}: VideoSourceSelectorProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      setSelectedFile(file);
      onVideoFileSelected(file);
    }
  };

  const handleFileButtonClick = () => {
    fileInputRef.current?.click();
  };

  return (
    <div className="absolute inset-0 text-white flex items-center justify-center p-8">
      <div className="max-w-2xl w-full space-y-8">
        {/* Main Title Card */}
        <GlassContainer
          className="rounded-3xl shadow-2xl hover:scale-105 transition-transform duration-200"
          role="banner"
        >
          <div className="p-8 text-center">
            <h1 className="text-5xl font-bold text-gray-100 mb-4">FastVLM WebGPU</h1>
            <p className="text-xl text-gray-300 leading-relaxed">
              Real-time video captioning powered by{" "}
              <a
                href="https://huggingface.co/onnx-community/FastVLM-0.5B-ONNX"
                className="text-blue-400 underline hover:text-blue-300 transition-colors"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="FastVLM-0.5B model on Hugging Face"
              >
                FastVLM-0.5B
              </a>
            </p>
          </div>
        </GlassContainer>

        {/* Mode Selection Card */}
        <GlassContainer className="rounded-2xl shadow-2xl" role="radiogroup" aria-label="Analysis mode">
          <div className="p-4 grid grid-cols-2 gap-3">
            {MODES.map(({ value, label, description }) => (
              <button
                key={value}
                type="button"
                role="radio"
                aria-checked={mode === value}
                onClick={() => onModeChange(value)}
                className={`rounded-xl p-3 text-left border transition-colors ${
                  mode === value ? "bg-blue-500/25 border-blue-400/50" : "border-white/10 hover:bg-white/10"
                }`}
              >
                <div className="text-gray-100 font-medium">{label}</div>
                <div className="text-gray-400 text-xs">{description}</div>
              </button>
            ))}
          </div>
        </GlassContainer>

        {/* Source Selection Card */}
        <GlassContainer
          className="rounded-2xl shadow-2xl"
          role="region"
          aria-labelledby="source-selection-title"
        >
          <div className="p-6">
            <h2 id="source-selection-title" className="text-lg font-semibold text-gray-200 mb-4 text-center">
              Choose Video Source
            </h2>
            <p className="text-gray-300 text-sm mb-6 text-center">
              Select your video source to start {mode === "caption" ? "captioning" : "matching"}
            </p>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Webcam Option */}
              <div className="flex flex-col items-center space-y-3">
                <div className="w-16 h-16 rounded-full bg-blue-500/20 flex items-center justify-center">
                  <svg className="w-8 h-8 text-blue-400" fill="currentColor" viewBox="0 0 20 20">
                    <path
                      fillRule="evenodd"
                      d="M4 3a2 2 0 00-2 2v10a2 2 0 002 2h12a2 2 0 002-2V5a2 2 0 00-2-2H4zm12 12H4l4-8 3 6 2-4 3 6z"
                      clipRule="evenodd"
                    />
                  </svg>
                </div>
                <h3 className="text-gray-200 font-medium">Live Webcam</h3>
                <p className="text-gray-400 text-xs text-center">
                  Use your webcam for real-time video captioning
                </p>
                <GlassButton
                  onClick={onWebcamSelected}
                  className="px-6 py-3"
                  aria-label="Use webcam for captioning"
                >
                  Use Webcam
                </GlassButton>
              </div>

              {/* Video File Option */}
              <div className="flex flex-col items-center space-y-3">
                <div className="w-16 h-16 rounded-full bg-purple-500/20 flex items-center justify-center">
                  <svg className="w-8 h-8 text-purple-400" fill="currentColor" viewBox="0 0 20 20">
                    <path d="M8 2a2 2 0 00-2 2v12a2 2 0 002 2h8a2 2 0 002-2V7.414A2 2 0 0017.414 6L14 2.586A2 2 0 0012.586 2H8z" />
                    <path d="M9 6a1 1 0 011-1h1a1 1 0 110 2h-1a1 1 0 01-1-1z" />
                    <path d="M9 9a1 1 0 011-1h1a1 1 0 110 2h-1a1 1 0 01-1-1z" />
                    <path d="M9 12a1 1 0 011-1h1a1 1 0 110 2h-1a1 1 0 01-1-1z" />
                  </svg>
                </div>
                <h3 className="text-gray-200 font-medium">Video File</h3>
                <p className="text-gray-400 text-xs text-center">
                  Upload a video file to analyze and caption
                </p>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="video/*"
                  onChange={handleFileChange}
                  className="hidden"
                  aria-label="Select video file"
                />
                <GlassButton
                  onClick={handleFileButtonClick}
                  className="px-6 py-3"
                  aria-label="Upload video file for captioning"
                >
                  Upload Video
                </GlassButton>
                {selectedFile && (
                  <p className="text-green-400 text-xs">
                    Selected: {selectedFile.name}
                  </p>
                )}
              </div>
            </div>
          </div>
        </GlassContainer>

        {/* Info Card */}
        <GlassContainer
          bgColor={GLASS_COLORS.DEFAULT_BG}
          className="rounded-2xl shadow-2xl"
        >
          <div className="p-4 text-center">
            <p className="text-gray-300 text-sm">
              Everything runs entirely in your browser. No data is sent to any server.
            </p>
          </div>
        </GlassContainer>
      </div>
    </div>
  );
}



