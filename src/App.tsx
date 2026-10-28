import { useState, useRef, useEffect, useCallback } from "react";
import WelcomeScreen from "./components/WelcomeScreen";
import VideoSourceSelector from "./components/VideoSourceSelector";
import WebcamPermissionDialog from "./components/WebcamPermissionDialog";
import LoadingScreen from "./components/LoadingScreen";
import CaptioningView from "./components/CaptioningView";
import MatchingView from "./components/MatchingView";
import type { AppMode } from "./types/embedding";

type AppState =
  | "welcome"
  | "selecting-source"
  | "requesting-permission"
  | "loading"
  | "captioning";

interface VideoSource {
  type: "webcam" | "file";
  stream?: MediaStream;
  file?: File;
}

export default function App() {
  const [appState, setAppState] = useState<AppState>("welcome");
  const [videoSource, setVideoSource] = useState<VideoSource | null>(null);
  const [mode, setMode] = useState<AppMode>("caption");
  const videoRef = useRef<HTMLVideoElement | null>(null);

  const handleStart = useCallback(() => {
    setAppState("selecting-source");
  }, []);

  const handleWebcamSelected = useCallback(() => {
    setAppState("requesting-permission");
  }, []);

  const handleVideoFileSelected = useCallback((file: File) => {
    setVideoSource({ type: "file", file });
    setAppState("loading");
  }, []);

  const handlePermissionGranted = useCallback((stream: MediaStream) => {
    setVideoSource({ type: "webcam", stream });
    setAppState("loading");
  }, []);

  const handleLoadingComplete = useCallback(() => {
    setAppState("captioning");
  }, []);

  useEffect(() => {
    const video = videoRef.current;
    if (!video || appState !== "captioning" || !videoSource) return;

    if (videoSource.type === "webcam" && videoSource.stream) {
      video.srcObject = videoSource.stream;
      video.play().catch(console.error);
    } else if (videoSource.type === "file" && videoSource.file) {
      const url = URL.createObjectURL(videoSource.file);
      video.src = url;
      video.play().catch(console.error);
      return () => URL.revokeObjectURL(url);
    }
  }, [appState, videoSource]);

  return (
    <div className="relative w-screen h-screen bg-black overflow-hidden">
      <video
        ref={videoRef}
        className={`absolute inset-0 w-full h-full object-cover ${
          appState === "captioning" ? "" : "hidden"
        }`}
        autoPlay
        playsInline
        muted={videoSource?.type === "webcam"}
        loop={videoSource?.type === "file"}
      />

      {appState === "welcome" && <WelcomeScreen onStart={handleStart} />}
      {appState === "selecting-source" && (
        <VideoSourceSelector
          mode={mode}
          onModeChange={setMode}
          onWebcamSelected={handleWebcamSelected}
          onVideoFileSelected={handleVideoFileSelected}
        />
      )}
      {appState === "requesting-permission" && (
        <WebcamPermissionDialog
          onPermissionGranted={handlePermissionGranted}
        />
      )}
      {appState === "loading" && (
        <LoadingScreen mode={mode} onComplete={handleLoadingComplete} />
      )}
      {appState === "captioning" && mode === "caption" && (
        <CaptioningView
          videoRef={videoRef}
          isVideoFile={videoSource?.type === "file"}
        />
      )}
      {appState === "captioning" && mode === "match" && (
        <MatchingView
          videoRef={videoRef}
          isVideoFile={videoSource?.type === "file"}
        />
      )}
    </div>
  );
}
