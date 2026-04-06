import React, {
  createContext,
  useState,
  useRef,
  useCallback,
  useEffect,
} from "react";
import { FilesetResolver, FaceLandmarker } from "@mediapipe/tasks-vision";

interface FaceDistanceContextValue {
  isEnabled: boolean;
  isReady: boolean;
  distanceCM: number | null;
  initError: string | null;
  enable: () => Promise<void>;
  disable: () => void;
  toggle: () => Promise<void>;
  detect: (video: HTMLVideoElement) => void;
}

const FaceDistanceContext = createContext<FaceDistanceContextValue | null>(
  null,
);

const MEDIAPIPE_WASM_PATH =
  "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.34/wasm";
const FACE_LANDMARKER_MODEL_PATH =
  "https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/latest/face_landmarker.task";

export { FaceDistanceContext };

export const FaceDistanceProvider: React.FC<React.PropsWithChildren> = ({
  children,
}) => {
  const [isEnabled, setIsEnabled] = useState(false);
  const [isReady, setIsReady] = useState(false);
  const [distanceCM, setDistanceCM] = useState<number | null>(null);
  const [initError, setInitError] = useState<string | null>(null);

  const faceLandmarkerRef = useRef<FaceLandmarker | null>(null);
  const isInitializedRef = useRef(false);
  const isInitializingRef = useRef(false);
  const smoothedDistanceRef = useRef<number | null>(null);

  const initialize = useCallback(async () => {
    if (isInitializedRef.current || isInitializingRef.current) return;
    isInitializingRef.current = true;

    try {
      const vision = await FilesetResolver.forVisionTasks(MEDIAPIPE_WASM_PATH);
      faceLandmarkerRef.current = await FaceLandmarker.createFromOptions(
        vision,
        {
          baseOptions: {
            modelAssetPath: FACE_LANDMARKER_MODEL_PATH,
            delegate: "GPU",
          },
          runningMode: "VIDEO",
          numFaces: 1,
          outputFaceBlendshapes: false,
          outputFacialTransformationMatrixes: true,
        },
      );

      isInitializedRef.current = true;
      setIsReady(true);
    } catch (error) {
      console.error("Failed to initialize face landmarker:", error);
      setInitError(
        error instanceof Error
          ? error.message
          : "Failed to load face distance tracker",
      );
      isInitializingRef.current = false;
    }
  }, []);

  const enable = useCallback(async () => {
    if (!isInitializedRef.current) {
      await initialize();
    }
    setIsEnabled(true);
  }, [initialize]);

  const disable = useCallback(() => {
    setIsEnabled(false);
    setDistanceCM(null);
    smoothedDistanceRef.current = null;
  }, []);

  const toggle = useCallback(async () => {
    if (isEnabled) {
      disable();
    } else {
      await enable();
    }
  }, [isEnabled, enable, disable]);

  const detect = useCallback(
    (video: HTMLVideoElement) => {
      if (!isEnabled || !faceLandmarkerRef.current || !isInitializedRef.current)
        return;

      const result = faceLandmarkerRef.current.detectForVideo(
        video,
        performance.now(),
      );

      let rawCM: number | null = null;

      // Method 1: Transformation matrix (robust to head rotation).
      // The matrix is column-major 4×4 — tz lives at index 14.
      // The canonical face model is defined in cm, so tz is already in cm.
      const matrix = result.facialTransformationMatrixes?.[0];
      if (matrix?.data) {
        const tz = matrix.data[14];
        if (tz !== 0 && isFinite(tz)) {
          const candidate = Math.abs(tz);
          if (candidate >= 10 && candidate <= 300) {
            rawCM = candidate;
          }
        }
      }

      // Method 2: Landmark-based fallback (pinhole camera model).
      if (rawCM === null && result.faceLandmarks?.length) {
        const landmarks = result.faceLandmarks[0];
        const leftEyeOuter = landmarks[33];
        const rightEyeOuter = landmarks[263];

        if (leftEyeOuter && rightEyeOuter) {
          const dx = (rightEyeOuter.x - leftEyeOuter.x) * video.videoWidth;
          const dy = (rightEyeOuter.y - leftEyeOuter.y) * video.videoHeight;
          const pixelDist = Math.sqrt(dx * dx + dy * dy);

          if (pixelDist > 1) {
            // MediaPipe face_geometry internally estimates f ≈ max(w,h);
            // use the same assumption so both methods stay consistent.
            const focalLengthPx = Math.max(
              video.videoWidth,
              video.videoHeight,
            );
            // Landmarks 33/263 are outer eye corners — biocular width ≈ 90 mm.
            const BIOCULAR_WIDTH_MM = 90;
            rawCM = (BIOCULAR_WIDTH_MM * focalLengthPx) / (pixelDist * 10);
          }
        }
      }

      if (rawCM === null) {
        smoothedDistanceRef.current = null;
        setDistanceCM(null);
        return;
      }

      // Exponential moving average to reduce frame-to-frame jitter.
      const EMA_ALPHA = 0.3;
      const prev = smoothedDistanceRef.current;
      const smoothed =
        prev === null ? rawCM : prev + EMA_ALPHA * (rawCM - prev);
      smoothedDistanceRef.current = smoothed;
      setDistanceCM(smoothed);
    },
    [isEnabled],
  );

  useEffect(() => {
    return () => {
      faceLandmarkerRef.current?.close();
      isInitializedRef.current = false;
    };
  }, []);

  return (
    <FaceDistanceContext.Provider
      value={{
        isEnabled,
        isReady,
        distanceCM,
        initError,
        enable,
        disable,
        toggle,
        detect,
      }}
    >
      {children}
    </FaceDistanceContext.Provider>
  );
};
