import { useState, useRef, useEffect, useCallback } from "react";
import MediaControls from "./MediaControls";
import DraggableContainer from "./DraggableContainer";
import LabelInput from "./LabelInput";
import MatchResults from "./MatchResults";
import { useEmbeddingContext } from "../context/useEmbeddingContext";
import { EMBEDDING, MATCH_LABELS, TIMING } from "../constants";
import type { LabelScore } from "../types/embedding";

interface MatchingViewProps {
  videoRef: React.RefObject<HTMLVideoElement | null>;
  isVideoFile?: boolean;
}

/** Both sides are L2-normalized, so the dot product is the cosine similarity. */
function dot(a: Float32Array, b: Float32Array): number {
  let sum = 0;
  for (let i = 0; i < a.length; ++i) sum += a[i] * b[i];
  return sum;
}

function useMatchingLoop(
  videoRef: React.RefObject<HTMLVideoElement | null>,
  isRunning: boolean,
  labelsRef: React.RefObject<string[]>,
  onScoresUpdate: (scores: LabelScore[]) => void,
  onError: (error: string) => void,
) {
  const { isLoaded, embedFrame, embedQueries } = useEmbeddingContext();
  const onScoresUpdateRef = useRef(onScoresUpdate);
  const onErrorRef = useRef(onError);

  useEffect(() => {
    onScoresUpdateRef.current = onScoresUpdate;
  }, [onScoresUpdate]);

  useEffect(() => {
    onErrorRef.current = onError;
  }, [onError]);

  useEffect(() => {
    if (!isRunning || !isLoaded) return;

    const controller = new AbortController();
    const signal = controller.signal;
    const video = videoRef.current;
    const matchLoop = async () => {
      while (!signal.aborted) {
        const labels = labelsRef.current;
        if (video && video.readyState >= 2 && !video.paused && video.videoWidth > 0 && labels.length > 0) {
          try {
            const labelVectors = await embedQueries(labels);
            const frameVector = await embedFrame(video);
            const scores = labels
              .map((label, i) => ({ label, score: dot(frameVector, labelVectors[i]) }))
              .sort((a, b) => b.score - a.score)
              .slice(0, EMBEDDING.MAX_RESULTS);
            if (!signal.aborted) onScoresUpdateRef.current(scores);
          } catch (error) {
            if (!signal.aborted) {
              const message = error instanceof Error ? error.message : String(error);
              onErrorRef.current(message);
              console.error("Error matching frame:", error);
            }
          }
        }
        if (signal.aborted) break;
        await new Promise((resolve) => setTimeout(resolve, TIMING.FRAME_CAPTURE_DELAY));
      }
    };

    // NB: deferred so React strict mode's double effect can abort before the loop starts
    setTimeout(matchLoop, 0);

    return () => controller.abort();
  }, [isRunning, isLoaded, embedFrame, embedQueries, labelsRef, videoRef]);
}

export default function MatchingView({ videoRef, isVideoFile = false }: MatchingViewProps) {
  const [scores, setScores] = useState<LabelScore[]>([]);
  const [isLoopRunning, setIsLoopRunning] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const { device } = useEmbeddingContext();

  // Ref so label edits take effect without restarting the loop
  const labelsRef = useRef<string[]>([...MATCH_LABELS.defaults]);

  const handleLabelsChange = useCallback((labels: string[]) => {
    labelsRef.current = labels;
    if (labels.length === 0) setScores([]);
    setError(null);
  }, []);

  const handleScoresUpdate = useCallback((newScores: LabelScore[]) => {
    setScores(newScores);
    setError(null);
  }, []);

  const handleError = useCallback((errorMessage: string) => {
    setError(errorMessage);
  }, []);

  useMatchingLoop(videoRef, isLoopRunning, labelsRef, handleScoresUpdate, handleError);

  const handleToggleLoop = useCallback(() => {
    setIsLoopRunning((prev) => !prev);
    if (error) setError(null);
  }, [error]);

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

        <DraggableContainer initialPosition="bottom-left">
          <LabelInput onLabelsChange={handleLabelsChange} />
        </DraggableContainer>

        <DraggableContainer initialPosition="bottom-right">
          <MatchResults scores={scores} isRunning={isLoopRunning} error={error} device={device} />
        </DraggableContainer>
      </div>
    </div>
  );
}
