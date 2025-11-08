import { useState, useEffect, useRef, useCallback, useMemo } from "react";
import LoadingScreen from "./components/LoadingScreen";
import CaptioningView from "./components/CaptioningView";
import WelcomeScreen from "./components/WelcomeScreen";
import WebcamPermissionDialog from "./components/WebcamPermissionDialog";
import VideoSourceSelector from "./components/VideoSourceSelector";
import { ModeSelector } from "./components/ModeSelector";
import { SAMView } from "./components/SAMView";
import type { AppState, VideoSourceType, AppMode } from "./types";

export default function App() {
  const [appMode, setAppMode] = useState<AppMode | null>(null);
  const [appState, setAppState] = useState<AppState>("selecting-mode");
  const [videoSourceType, setVideoSourceType] = useState<VideoSourceType | null>(null);
  const [webcamStream, setWebcamStream] = useState<MediaStream | null>(null);
  const [videoFile, setVideoFile] = useState<File | null>(null);
  const [isVideoReady, setIsVideoReady] = useState(false);
  const videoRef = useRef<HTMLVideoElement | null>(null);

  const handleModeSelect = useCallback((mode: AppMode) => {
    setAppMode(mode);
    if (mode === "sam") {
      // SAM mode goes straight to loading
      setAppState("loading");
    } else {
      // VLM mode requires video source selection
      setAppState("selecting-source");
    }
  }, []);

  const handleWebcamSelected = useCallback(() => {
    setVideoSourceType("webcam");
    setAppState("requesting-permission");
  }, []);

  const handleVideoFileSelected = useCallback((file: File) => {
    setVideoFile(file);
    setVideoSourceType("file");
    setAppState("welcome");
  }, []);

  const handlePermissionGranted = useCallback((stream: MediaStream) => {
    setWebcamStream(stream);
    setAppState("welcome");
  }, []);

  const handleStart = useCallback(() => {
    setAppState("loading");
  }, []);

  const handleLoadingComplete = useCallback(() => {
    if (appMode === "sam") {
      setAppState("segmenting");
    } else {
      setAppState("captioning");
    }
  }, [appMode]);

  const playVideo = useCallback(async (video: HTMLVideoElement) => {
    try {
      await video.play();
    } catch (error) {
      console.error("Failed to play video:", error);
    }
  }, []);

  const setupVideo = useCallback(
    (video: HTMLVideoElement, stream: MediaStream) => {
      video.srcObject = stream;
      video.src = "";

      const handleCanPlay = () => {
        setIsVideoReady(true);
        playVideo(video);
      };

      video.addEventListener("canplay", handleCanPlay, { once: true });

      return () => {
        video.removeEventListener("canplay", handleCanPlay);
      };
    },
    [playVideo],
  );

  const setupVideoFile = useCallback(
    (video: HTMLVideoElement, file: File) => {
      const url = URL.createObjectURL(file);
      video.src = url;
      video.srcObject = null;
      video.load();

      const handleCanPlay = () => {
        setIsVideoReady(true);
        playVideo(video);
      };

      video.addEventListener("canplay", handleCanPlay, { once: true });

      return () => {
        video.removeEventListener("canplay", handleCanPlay);
        URL.revokeObjectURL(url);
      };
    },
    [playVideo],
  );

  useEffect(() => {
    if (webcamStream && videoRef.current && videoSourceType === "webcam") {
      const video = videoRef.current;
      video.src = "";
      video.srcObject = null;
      video.load();

      const cleanup = setupVideo(video, webcamStream);
      return cleanup;
    }
  }, [webcamStream, setupVideo, videoSourceType]);

  useEffect(() => {
    if (videoFile && videoRef.current && videoSourceType === "file") {
      const video = videoRef.current;
      video.srcObject = null;
      video.src = "";
      video.load();

      const cleanup = setupVideoFile(video, videoFile);
      return cleanup;
    }
  }, [videoFile, setupVideoFile, videoSourceType]);

  const videoBlurState = useMemo(() => {
    switch (appState) {
      case "selecting-mode":
        return "blur(20px) brightness(0.2) saturate(0.5)";
      case "selecting-source":
        return "blur(20px) brightness(0.2) saturate(0.5)";
      case "requesting-permission":
        return "blur(20px) brightness(0.2) saturate(0.5)";
      case "welcome":
        return "blur(12px) brightness(0.3) saturate(0.7)";
      case "loading":
        return "blur(8px) brightness(0.4) saturate(0.8)";
      case "captioning":
        return "none";
      case "segmenting":
        return "none";
      default:
        return "blur(20px) brightness(0.2) saturate(0.5)";
    }
  }, [appState]);

  return (
    <div className="App relative h-screen overflow-hidden">
      <div className="absolute inset-0 bg-gray-900" />

      {(webcamStream || videoFile) && (
        <video
          ref={videoRef}
          autoPlay
          muted={videoSourceType === "webcam"}
          playsInline
          loop={videoSourceType === "file"}
          className="absolute inset-0 w-full h-full object-cover transition-all duration-1000 ease-out"
          style={{
            filter: videoBlurState,
            opacity: isVideoReady ? 1 : 0,
          }}
        />
      )}

      {appState !== "captioning" && appState !== "segmenting" && (
        <div className="absolute inset-0 bg-gray-900/80 backdrop-blur-sm" />
      )}

      {appState === "selecting-mode" && <ModeSelector onModeSelect={handleModeSelect} />}

      {appState === "selecting-source" && (
        <VideoSourceSelector onWebcamSelected={handleWebcamSelected} onVideoFileSelected={handleVideoFileSelected} />
      )}

      {appState === "requesting-permission" && <WebcamPermissionDialog onPermissionGranted={handlePermissionGranted} />}

      {appState === "welcome" && <WelcomeScreen onStart={handleStart} />}

      {appState === "loading" && <LoadingScreen onComplete={handleLoadingComplete} mode={appMode || "vlm"} />}

      {appState === "captioning" && <CaptioningView videoRef={videoRef} isVideoFile={videoSourceType === "file"} />}

      {appState === "segmenting" && <SAMView videoRef={videoRef} />}
    </div>
  );
}
