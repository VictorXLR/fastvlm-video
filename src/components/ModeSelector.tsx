import React from "react";
import GlassContainer from "./GlassContainer";
import GlassButton from "./GlassButton";
import type { AppMode } from "../types";

interface ModeSelectorProps {
  onModeSelect: (mode: AppMode) => void;
}

export const ModeSelector: React.FC<ModeSelectorProps> = ({ onModeSelect }) => {
  return (
    <div className="fixed inset-0 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm z-50">
      <GlassContainer className="max-w-2xl w-full p-8">
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold text-white mb-2">FastVLM WebGPU</h1>
          <p className="text-white/60">Select a mode to get started</p>
        </div>

        <div className="grid md:grid-cols-2 gap-6">
          {/* VLM Mode */}
          <div
            onClick={() => onModeSelect("vlm")}
            className="group cursor-pointer p-6 rounded-lg border-2 border-white/10 hover:border-blue-400/50 transition-all bg-white/5 hover:bg-white/10"
          >
            <div className="mb-4">
              <div className="w-12 h-12 rounded-lg bg-blue-500/20 flex items-center justify-center mb-3">
                <svg
                  className="w-6 h-6 text-blue-400"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z"
                  />
                </svg>
              </div>
              <h2 className="text-xl font-semibold text-white mb-2">Video Captioning (VLM)</h2>
              <p className="text-sm text-white/60 mb-4">
                Real-time video analysis and captioning using FastVLM-0.5B. Describe what you see in videos and
                webcam streams.
              </p>
            </div>

            <ul className="space-y-2 text-sm text-white/50 mb-4">
              <li className="flex items-center gap-2">
                <span className="text-green-400">✓</span>
                Webcam or video file support
              </li>
              <li className="flex items-center gap-2">
                <span className="text-green-400">✓</span>
                Real-time frame analysis
              </li>
              <li className="flex items-center gap-2">
                <span className="text-green-400">✓</span>
                Custom prompt instructions
              </li>
              <li className="flex items-center gap-2">
                <span className="text-green-400">✓</span>
                Streaming text generation
              </li>
            </ul>

            <GlassButton onClick={() => {}} className="w-full group-hover:bg-blue-500/20">
              Get Started with VLM
            </GlassButton>
          </div>

          {/* SAM Mode */}
          <div
            onClick={() => onModeSelect("sam")}
            className="group cursor-pointer p-6 rounded-lg border-2 border-white/10 hover:border-purple-400/50 transition-all bg-white/5 hover:bg-white/10"
          >
            <div className="mb-4">
              <div className="w-12 h-12 rounded-lg bg-purple-500/20 flex items-center justify-center mb-3">
                <svg
                  className="w-6 h-6 text-purple-400"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"
                  />
                </svg>
              </div>
              <h2 className="text-xl font-semibold text-white mb-2">Image Segmentation (SAM)</h2>
              <p className="text-sm text-white/60 mb-4">
                Precise object segmentation using Segment Anything Model (SlimSAM). Isolate objects in images with
                point or box prompts.
              </p>
            </div>

            <ul className="space-y-2 text-sm text-white/50 mb-4">
              <li className="flex items-center gap-2">
                <span className="text-green-400">✓</span>
                Point-based segmentation
              </li>
              <li className="flex items-center gap-2">
                <span className="text-green-400">✓</span>
                Bounding box prompts
              </li>
              <li className="flex items-center gap-2">
                <span className="text-green-400">✓</span>
                Multiple object masks
              </li>
              <li className="flex items-center gap-2">
                <span className="text-green-400">✓</span>
                Image upload or capture
              </li>
            </ul>

            <GlassButton onClick={() => {}} className="w-full group-hover:bg-purple-500/20">
              Get Started with SAM
            </GlassButton>
          </div>
        </div>

        <div className="mt-8 text-center text-xs text-white/40">
          <p>Both modes run 100% in your browser with WebGPU acceleration</p>
          <p className="mt-1">Your data never leaves your device</p>
        </div>
      </GlassContainer>
    </div>
  );
};
