import React, { useRef } from "react";
import GlassButton from "./GlassButton";
import type { SAMInteractionMode } from "../types/sam";

interface SAMControlsProps {
  interactionMode: SAMInteractionMode;
  onInteractionModeChange: (mode: SAMInteractionMode) => void;
  onImageUpload: (file: File) => void;
  onCaptureFromVideo: () => void;
  onSegment: () => void;
  onClear: () => void;
  hasImage: boolean;
  hasPrompts: boolean;
  isProcessing: boolean;
  videoElement?: HTMLVideoElement | null;
}

export const SAMControls: React.FC<SAMControlsProps> = ({
  interactionMode,
  onInteractionModeChange,
  onImageUpload,
  onCaptureFromVideo,
  onSegment,
  onClear,
  hasImage,
  hasPrompts,
  isProcessing,
  videoElement,
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file && file.type.startsWith("image/")) {
      onImageUpload(file);
    }
  };

  const handleUploadClick = () => {
    fileInputRef.current?.click();
  };

  return (
    <div className="space-y-4">
      {/* Image Source Controls */}
      <div className="space-y-2">
        <p className="text-sm text-white/60 font-medium">Image Source</p>
        <div className="flex gap-2 flex-wrap">
          <GlassButton onClick={handleUploadClick}>Upload Image</GlassButton>
          {videoElement && <GlassButton onClick={onCaptureFromVideo}>Capture from Video</GlassButton>}
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            onChange={handleFileSelect}
            className="hidden"
            aria-label="Upload image file"
          />
        </div>
      </div>

      {/* Interaction Mode Controls */}
      {hasImage && (
        <div className="space-y-2">
          <p className="text-sm text-white/60 font-medium">Interaction Mode</p>
          <div className="grid grid-cols-2 gap-2">
            <GlassButton
              onClick={() => onInteractionModeChange("add-foreground")}
              className={interactionMode === "add-foreground" ? "ring-2 ring-green-400" : ""}
            >
              Add Point (+)
            </GlassButton>
            <GlassButton
              onClick={() => onInteractionModeChange("add-background")}
              className={interactionMode === "add-background" ? "ring-2 ring-red-400" : ""}
            >
              Remove Point (-)
            </GlassButton>
            <GlassButton
              onClick={() => onInteractionModeChange("draw-box")}
              className={interactionMode === "draw-box" ? "ring-2 ring-blue-400" : ""}
            >
              Draw Box
            </GlassButton>
            <GlassButton
              onClick={() => onInteractionModeChange("view")}
              className={interactionMode === "view" ? "ring-2 ring-white" : ""}
            >
              View Only
            </GlassButton>
          </div>
        </div>
      )}

      {/* Action Controls */}
      {hasImage && (
        <div className="space-y-2">
          <p className="text-sm text-white/60 font-medium">Actions</p>
          <div className="flex gap-2 flex-wrap">
            <GlassButton onClick={onSegment} disabled={!hasPrompts || isProcessing}>
              {isProcessing ? "Processing..." : "Generate Masks"}
            </GlassButton>
            <GlassButton onClick={onClear} disabled={!hasPrompts && !hasImage}>
              Clear All
            </GlassButton>
          </div>
        </div>
      )}

      {/* Instructions */}
      <div className="text-xs text-white/40 space-y-1">
        <p>1. Upload an image or capture from video</p>
        <p>2. Click on the image to add foreground/background points</p>
        <p>3. Or draw a bounding box around the object</p>
        <p>4. Click "Generate Masks" to segment</p>
      </div>
    </div>
  );
};
