import { useState, useRef, useEffect, useCallback } from "react";
import MediaControls from "./MediaControls";
import DraggableContainer from "./DraggableContainer";
import PromptInput from "./PromptInput";
import LiveCaption from "./LiveCaption";
import FaceDistanceDisplay from "./FaceDistanceDisplay";
import { useVLMContext } from "../context/useVLMContext";
import { useFaceDistance } from "../context/useFaceDistance";
import { PROMPTS, TIMING } from "../constants";
import { hasVideoFrame, waitForVideoFrame } from "../utils/firstReport";

interface CaptioningViewProps {
  videoRef: React.RefObject<HTMLVideoElement | null>;
  isVideoFile?: boolean;
}

function useCaptioningLoop(
  videoRef: React.RefObject<HTMLVideoElement | null>,
  isRunning: boolean,
  promptRef: React.RefObject<string>,
  onCaptionUpdate: (caption: string) => void,
  onError: (error: string) => void,
) {
  const { isLoaded, runInference } = useVLMContext();
  const { isEnabled: isFaceDistanceEnabled, detect: detectFace } =
    useFaceDistance();
  const abortControllerRef = useRef<AbortController | null>(null);
  const onCaptionUpdateRef = useRef(onCaptionUpdate);
  const onErrorRef = useRef(onError);
  const isFaceDistanceEnabledRef = useRef(isFaceDistanceEnabled);
  const detectFaceRef = useRef(detectFace);
  const hasReport = useRef(false);

  useEffect(() => {
    onCaptionUpdateRef.current = onCaptionUpdate;
  }, [onCaptionUpdate]);

  useEffect(() => {
    onErrorRef.current = onError;
  }, [onError]);

  useEffect(() => {
    isFaceDistanceEnabledRef.current = isFaceDistanceEnabled;
  }, [isFaceDistanceEnabled]);

  useEffect(() => {
    detectFaceRef.current = detectFace;
  }, [detectFace]);

  useEffect(() => {
    abortControllerRef.current?.abort();
    if (!isRunning || !isLoaded) return;

    abortControllerRef.current = new AbortController();
    const signal = abortControllerRef.current.signal;
    const video = videoRef.current;
    if (!video) return;
    const publish = (text: string) => {
      if (!text || signal.aborted) return;
      if (!hasReport.current) {
        hasReport.current = true;
        performance.measure("fastvlm:first-report", "fastvlm:source-selected");
        performance.measure("fastvlm:first-report-from-start", "fastvlm:start");
        performance.measure("fastvlm:first-inference-to-text", "fastvlm:first-inference-start");
      }
      onCaptionUpdateRef.current(text);
    };
    const captureLoop = async () => {
      try {
        if (!hasReport.current && !(await waitForVideoFrame(video, signal))) return;
      } catch (error) {
        if (!signal.aborted) onErrorRef.current(error instanceof Error ? error.message : String(error));
        return;
      }
      while (!signal.aborted) {
        if (hasVideoFrame(video) && (!video.paused || !hasReport.current)) {
          try {
            if (hasReport.current && isFaceDistanceEnabledRef.current) {
              detectFaceRef.current(video);
            }
            const currentPrompt = promptRef.current || "";
            const firstAttempt = !hasReport.current;
            if (firstAttempt) performance.mark("fastvlm:first-inference-start");
            const result = await runInference(
              video,
              currentPrompt,
              publish,
              firstAttempt && currentPrompt === PROMPTS.default,
            );
            publish(result);
            if (firstAttempt && result && !signal.aborted) {
              performance.measure("fastvlm:first-report-complete", "fastvlm:source-selected");
            }
          } catch (error) {
            if (!signal.aborted) {
              const message =
                error instanceof Error ? error.message : String(error);
              onErrorRef.current(message);
              console.error("Error processing frame:", error);
            }
          }
        }
        if (signal.aborted) break;
        await new Promise((resolve) =>
          setTimeout(resolve, TIMING.FRAME_CAPTURE_DELAY),
        );
      }
    };

    // NB: wrap with a setTimeout to ensure abort controller can run before starting the loop
    // This is necessary for React's strict mode which calls effects twice in development.
    const timer = setTimeout(captureLoop, 0);

    return () => {
      clearTimeout(timer);
      abortControllerRef.current?.abort();
    };
  }, [isRunning, isLoaded, runInference, promptRef, videoRef]);
}

export default function CaptioningView({
  videoRef,
  isVideoFile = false,
}: CaptioningViewProps) {
  const [caption, setCaption] = useState<string>("");
  const [isLoopRunning, setIsLoopRunning] = useState<boolean>(true);
  const [currentPrompt, setCurrentPrompt] = useState<string>(PROMPTS.default);
  const [error, setError] = useState<string | null>(null);
  const {
    toggle: toggleFaceTracking,
    isEnabled: isFaceDistanceEnabled,
    distanceCM,
  } = useFaceDistance();
  const { isLoaded } = useVLMContext();

  // Use ref to store current prompt to avoid loop restarts
  const promptRef = useRef<string>(currentPrompt);

  // Update prompt ref when state changes
  useEffect(() => {
    promptRef.current = currentPrompt;
  }, [currentPrompt]);

  const handleCaptionUpdate = useCallback((newCaption: string) => {
    setCaption(newCaption);
    setError(null);
  }, []);

  const handleError = useCallback((errorMessage: string) => {
    setError(errorMessage);
    setCaption(`Error: ${errorMessage}`);
  }, []);

  useCaptioningLoop(
    videoRef,
    isLoopRunning,
    promptRef,
    handleCaptionUpdate,
    handleError,
  );

  const handlePromptChange = useCallback((prompt: string) => {
    setCurrentPrompt(prompt);
    setError(null);
  }, []);

  const handleToggleLoop = useCallback(() => {
    setIsLoopRunning((prev) => !prev);
    if (error) setError(null);
  }, [error]);

  const handleToggleFaceTracking = useCallback(() => {
    toggleFaceTracking();
  }, [toggleFaceTracking]);

  return (
    <div className="absolute inset-0 text-white">
      <div className="relative w-full h-full">
        <MediaControls
          videoRef={videoRef}
          isRunning={isLoopRunning}
          onToggleRunning={handleToggleLoop}
          error={error}
          isVideoFile={isVideoFile}
        />

        {/* Draggable Prompt Input - Bottom Left */}
        <DraggableContainer initialPosition="bottom-left">
          <PromptInput onPromptChange={handlePromptChange} />
        </DraggableContainer>

        {/* Draggable Live Caption - Bottom Right */}
        <DraggableContainer initialPosition="bottom-right">
          <LiveCaption
            caption={caption}
            isRunning={isLoopRunning}
            error={error}
          />
        </DraggableContainer>

        {/* Draggable Face Distance Display - Top Left */}
        <DraggableContainer initialPosition="top-left">
          <FaceDistanceDisplay
            distanceCM={distanceCM}
            isEnabled={isFaceDistanceEnabled}
            isReady={isLoaded}
            initError={error}
            onToggle={handleToggleFaceTracking}
          />
        </DraggableContainer>
      </div>
    </div>
  );
}
