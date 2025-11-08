import React, { useRef, useEffect, useState, useCallback } from "react";
import type { PointPrompt, BoxPrompt, SegmentationMask, SAMInteractionMode } from "../types/sam";
import { SAM_CONFIG } from "../constants";

interface SAMCanvasProps {
  imageUrl: string | null;
  points: PointPrompt[];
  boxes: BoxPrompt[];
  masks: SegmentationMask[];
  interactionMode: SAMInteractionMode;
  onAddPoint?: (point: PointPrompt) => void;
  onAddBox?: (box: BoxPrompt) => void;
  onCanvasReady?: (width: number, height: number) => void;
}

export const SAMCanvas: React.FC<SAMCanvasProps> = ({
  imageUrl,
  points,
  boxes,
  masks,
  interactionMode,
  onAddPoint,
  onAddBox,
  onCanvasReady,
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const imageRef = useRef<HTMLImageElement | null>(null);
  const [dimensions, setDimensions] = useState({ width: 0, height: 0 });
  const [isDrawingBox, setIsDrawingBox] = useState(false);
  const [boxStart, setBoxStart] = useState<{ x: number; y: number } | null>(null);
  const [currentBoxEnd, setCurrentBoxEnd] = useState<{ x: number; y: number } | null>(null);

  // Load image
  useEffect(() => {
    if (!imageUrl) {
      setDimensions({ width: 0, height: 0 });
      return;
    }

    const img = new Image();
    img.onload = () => {
      imageRef.current = img;
      setDimensions({ width: img.width, height: img.height });
      onCanvasReady?.(img.width, img.height);
    };
    img.src = imageUrl;
  }, [imageUrl, onCanvasReady]);

  // Render canvas
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !imageRef.current) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    // Clear canvas
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // Draw image
    ctx.drawImage(imageRef.current, 0, 0);

    // Draw masks
    masks.forEach((maskData) => {
      if (!maskData.mask) return;

      // Create mask overlay
      const maskCanvas = document.createElement("canvas");
      maskCanvas.width = canvas.width;
      maskCanvas.height = canvas.height;
      const maskCtx = maskCanvas.getContext("2d");
      if (!maskCtx) return;

      // Convert mask tensor to image data
      const imageData = maskCtx.createImageData(canvas.width, canvas.height);
      const maskArray = maskData.mask.data;

      for (let i = 0; i < maskArray.length; i++) {
        const pixelIndex = i * 4;
        const maskValue = maskArray[i] > 0 ? 1 : 0;

        if (maskValue) {
          // Apply blue overlay for masked regions
          imageData.data[pixelIndex] = 0; // R
          imageData.data[pixelIndex + 1] = 120; // G
          imageData.data[pixelIndex + 2] = 255; // B
          imageData.data[pixelIndex + 3] = 102; // A (0.4 * 255)
        }
      }

      maskCtx.putImageData(imageData, 0, 0);
      ctx.drawImage(maskCanvas, 0, 0);
    });

    // Draw boxes
    ctx.strokeStyle = SAM_CONFIG.COLORS.BOX;
    ctx.lineWidth = SAM_CONFIG.BOX_LINE_WIDTH;
    boxes.forEach((box) => {
      ctx.strokeRect(box.x1, box.y1, box.x2 - box.x1, box.y2 - box.y1);
    });

    // Draw current box being drawn
    if (isDrawingBox && boxStart && currentBoxEnd) {
      ctx.strokeStyle = SAM_CONFIG.COLORS.BOX;
      ctx.lineWidth = SAM_CONFIG.BOX_LINE_WIDTH;
      ctx.setLineDash([5, 5]);
      ctx.strokeRect(boxStart.x, boxStart.y, currentBoxEnd.x - boxStart.x, currentBoxEnd.y - boxStart.y);
      ctx.setLineDash([]);
    }

    // Draw points
    points.forEach((point) => {
      ctx.fillStyle = point.label === 1 ? SAM_CONFIG.COLORS.FOREGROUND_POINT : SAM_CONFIG.COLORS.BACKGROUND_POINT;
      ctx.beginPath();
      ctx.arc(point.x, point.y, SAM_CONFIG.POINT_RADIUS, 0, 2 * Math.PI);
      ctx.fill();

      // Add outline
      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = 2;
      ctx.stroke();
    });
  }, [imageRef.current, points, boxes, masks, isDrawingBox, boxStart, currentBoxEnd]);

  const getCanvasCoordinates = useCallback((e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return null;

    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;

    return {
      x: Math.floor((e.clientX - rect.left) * scaleX),
      y: Math.floor((e.clientY - rect.top) * scaleY),
    };
  }, []);

  const handleCanvasClick = useCallback(
    (e: React.MouseEvent<HTMLCanvasElement>) => {
      if (interactionMode === "view") return;

      const coords = getCanvasCoordinates(e);
      if (!coords) return;

      if (interactionMode === "add-foreground") {
        onAddPoint?.({ x: coords.x, y: coords.y, label: 1 });
      } else if (interactionMode === "add-background") {
        onAddPoint?.({ x: coords.x, y: coords.y, label: 0 });
      }
    },
    [interactionMode, getCanvasCoordinates, onAddPoint],
  );

  const handleMouseDown = useCallback(
    (e: React.MouseEvent<HTMLCanvasElement>) => {
      if (interactionMode !== "draw-box") return;

      const coords = getCanvasCoordinates(e);
      if (!coords) return;

      setIsDrawingBox(true);
      setBoxStart(coords);
      setCurrentBoxEnd(coords);
    },
    [interactionMode, getCanvasCoordinates],
  );

  const handleMouseMove = useCallback(
    (e: React.MouseEvent<HTMLCanvasElement>) => {
      if (!isDrawingBox || interactionMode !== "draw-box") return;

      const coords = getCanvasCoordinates(e);
      if (!coords) return;

      setCurrentBoxEnd(coords);
    },
    [isDrawingBox, interactionMode, getCanvasCoordinates],
  );

  const handleMouseUp = useCallback(
    (e: React.MouseEvent<HTMLCanvasElement>) => {
      if (!isDrawingBox || !boxStart || interactionMode !== "draw-box") return;

      const coords = getCanvasCoordinates(e);
      if (!coords) return;

      // Only add box if it has meaningful size
      const width = Math.abs(coords.x - boxStart.x);
      const height = Math.abs(coords.y - boxStart.y);

      if (width > 10 && height > 10) {
        onAddBox?.({
          x1: Math.min(boxStart.x, coords.x),
          y1: Math.min(boxStart.y, coords.y),
          x2: Math.max(boxStart.x, coords.x),
          y2: Math.max(boxStart.y, coords.y),
        });
      }

      setIsDrawingBox(false);
      setBoxStart(null);
      setCurrentBoxEnd(null);
    },
    [isDrawingBox, boxStart, interactionMode, getCanvasCoordinates, onAddBox],
  );

  if (!imageUrl || dimensions.width === 0) {
    return (
      <div className="flex items-center justify-center w-full h-full min-h-[400px] bg-black/20 rounded-lg">
        <p className="text-white/60">No image loaded</p>
      </div>
    );
  }

  return (
    <div className="relative w-full h-full flex items-center justify-center">
      <canvas
        ref={canvasRef}
        width={dimensions.width}
        height={dimensions.height}
        className="max-w-full max-h-full cursor-crosshair border border-white/20 rounded-lg"
        onClick={handleCanvasClick}
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onMouseLeave={() => {
          if (isDrawingBox) {
            setIsDrawingBox(false);
            setBoxStart(null);
            setCurrentBoxEnd(null);
          }
        }}
      />
    </div>
  );
};
