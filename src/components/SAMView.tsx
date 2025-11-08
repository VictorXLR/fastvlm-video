import React, { useState, useCallback, useRef } from "react";
import { useSAMContext } from "../context/useSAMContext";
import { SAMCanvas } from "./SAMCanvas";
import { SAMControls } from "./SAMControls";
import GlassContainer from "./GlassContainer";
import DraggableContainer from "./DraggableContainer";
import type { PointPrompt, BoxPrompt, SegmentationMask, SAMInteractionMode, ImageSource } from "../types/sam";
import { SAM_MESSAGES } from "../constants";

interface SAMViewProps {
  videoRef?: React.RefObject<HTMLVideoElement | null>;
}

export const SAMView: React.FC<SAMViewProps> = ({ videoRef }) => {
  const { segment, isProcessing, modelState } = useSAMContext();

  const [imageUrl, setImageUrl] = useState<string | null>(null);
  const [imageSource, setImageSource] = useState<ImageSource | null>(null);
  const [points, setPoints] = useState<PointPrompt[]>([]);
  const [boxes, setBoxes] = useState<BoxPrompt[]>([]);
  const [masks, setMasks] = useState<SegmentationMask[]>([]);
  const [interactionMode, setInteractionMode] = useState<SAMInteractionMode>("add-foreground");
  const [statusMessage, setStatusMessage] = useState<string>(SAM_MESSAGES.NO_IMAGE);
  const canvasContainerRef = useRef<HTMLDivElement>(null);

  const handleImageUpload = useCallback((file: File) => {
    const url = URL.createObjectURL(file);
    setImageUrl(url);

    // Create image source
    const img = new Image();
    img.onload = () => {
      setImageSource({
        type: "upload",
        data: file,
        width: img.width,
        height: img.height,
      });
      setStatusMessage(SAM_MESSAGES.NO_PROMPTS);
    };
    img.src = url;

    // Clear previous state
    setPoints([]);
    setBoxes([]);
    setMasks([]);
  }, []);

  const handleCaptureFromVideo = useCallback(() => {
    if (!videoRef?.current) return;

    const video = videoRef.current;
    const canvas = document.createElement("canvas");
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    ctx.drawImage(video, 0, 0);

    canvas.toBlob((blob) => {
      if (!blob) return;

      const url = URL.createObjectURL(blob);
      setImageUrl(url);
      setImageSource({
        type: "video-frame",
        data: blob,
        width: canvas.width,
        height: canvas.height,
      });
      setStatusMessage(SAM_MESSAGES.NO_PROMPTS);

      // Clear previous state
      setPoints([]);
      setBoxes([]);
      setMasks([]);
    });
  }, [videoRef]);

  const handleAddPoint = useCallback((point: PointPrompt) => {
    setPoints((prev) => [...prev, point]);
    setMasks([]); // Clear previous masks when adding new prompts
  }, []);

  const handleAddBox = useCallback((box: BoxPrompt) => {
    setBoxes((prev) => [...prev, box]);
    setMasks([]); // Clear previous masks when adding new prompts
  }, []);

  const handleSegment = useCallback(async () => {
    if (!imageSource) {
      setStatusMessage(SAM_MESSAGES.NO_IMAGE);
      return;
    }

    if (points.length === 0 && boxes.length === 0) {
      setStatusMessage(SAM_MESSAGES.NO_PROMPTS);
      return;
    }

    try {
      setStatusMessage(SAM_MESSAGES.PROCESSING);

      const result = await segment(imageSource, {
        points: points.length > 0 ? points : undefined,
        boxes: boxes.length > 0 ? boxes : undefined,
      });

      setMasks(result.masks);
      setStatusMessage(
        `Generated ${result.masks.length} mask(s) in ${result.inferenceTime.toFixed(0)}ms`,
      );
    } catch (error) {
      console.error("Segmentation error:", error);
      setStatusMessage(SAM_MESSAGES.ERROR);
    }
  }, [imageSource, points, boxes, segment]);

  const handleClear = useCallback(() => {
    setPoints([]);
    setBoxes([]);
    setMasks([]);
    if (imageUrl) {
      setStatusMessage(SAM_MESSAGES.NO_PROMPTS);
    } else {
      setImageUrl(null);
      setImageSource(null);
      setStatusMessage(SAM_MESSAGES.NO_IMAGE);
    }
  }, [imageUrl]);

  const handleCanvasReady = useCallback((width: number, height: number) => {
    console.log(`Canvas ready: ${width}x${height}`);
  }, []);

  return (
    <div className="relative w-full h-full flex items-center justify-center p-4">
      {/* Main Canvas Area */}
      <div ref={canvasContainerRef} className="w-full h-full flex items-center justify-center">
        <SAMCanvas
          imageUrl={imageUrl}
          points={points}
          boxes={boxes}
          masks={masks}
          interactionMode={interactionMode}
          onAddPoint={handleAddPoint}
          onAddBox={handleAddBox}
          onCanvasReady={handleCanvasReady}
        />
      </div>

      {/* Controls Panel */}
      <DraggableContainer initialPosition="bottom-right" className="absolute">
        <GlassContainer className="p-4 min-w-[320px]">
          <div className="space-y-4">
            {/* Header */}
            <div className="border-b border-white/10 pb-2">
              <h2 className="text-lg font-semibold text-white">SAM Segmentation</h2>
              <p className="text-xs text-white/60 mt-1">{statusMessage}</p>
              <div className="flex items-center gap-2 mt-2">
                <div
                  className={`w-2 h-2 rounded-full ${
                    modelState === "ready"
                      ? "bg-green-400"
                      : modelState === "processing"
                        ? "bg-yellow-400 animate-pulse"
                        : modelState === "loading"
                          ? "bg-blue-400 animate-pulse"
                          : "bg-red-400"
                  }`}
                />
                <span className="text-xs text-white/60">
                  {modelState === "ready"
                    ? "Ready"
                    : modelState === "processing"
                      ? "Processing"
                      : modelState === "loading"
                        ? "Loading"
                        : "Not Ready"}
                </span>
              </div>
            </div>

            {/* Controls */}
            <SAMControls
              interactionMode={interactionMode}
              onInteractionModeChange={setInteractionMode}
              onImageUpload={handleImageUpload}
              onCaptureFromVideo={handleCaptureFromVideo}
              onSegment={handleSegment}
              onClear={handleClear}
              hasImage={!!imageUrl}
              hasPrompts={points.length > 0 || boxes.length > 0}
              isProcessing={isProcessing()}
              videoElement={videoRef?.current}
            />

            {/* Statistics */}
            {(points.length > 0 || boxes.length > 0 || masks.length > 0) && (
              <div className="text-xs text-white/40 space-y-1 pt-2 border-t border-white/10">
                <p>Points: {points.length} (+ {points.filter((p) => p.label === 1).length}, - {points.filter((p) => p.label === 0).length})</p>
                <p>Boxes: {boxes.length}</p>
                <p>Masks: {masks.length}</p>
              </div>
            )}
          </div>
        </GlassContainer>
      </DraggableContainer>
    </div>
  );
};
