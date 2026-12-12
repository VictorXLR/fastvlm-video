import { useState, useRef, useEffect, useCallback } from "react";
import WelcomeScreen from "./components/WelcomeScreen";
import VideoSourceSelector from "./components/VideoSourceSelector";
import WebcamPermissionDialog from "./components/WebcamPermissionDialog";
import LoadingScreen from "./components/LoadingScreen";
import CaptioningView from "./components/CaptioningView";
import { DEFAULT_MODEL } from "./constants/models";
import type { ModelPreset } from "./constants/models";
import { useVLMContext } from "./context/useVLMContext";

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
  const [model, setModel] = useState<ModelPreset>(DEFAULT_MODEL);
  const [videoSource, setVideoSource] = useState<VideoSource | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const { loadModel } = useVLMContext();

  const handleStart = useCallback(() => {
    performance.mark("fastvlm:start");
    setAppState("selecting-source");
    // Load only the explicitly selected preset, while the user picks a source.
    // The provider exposes any error to the loading screen.
    void loadModel(model).catch(() => {});
  }, [loadModel, model]);

  const handleWebcamSelected = useCallback(() => {
    setAppState("requesting-permission");
  }, []);

  const handleVideoFileSelected = useCallback((file: File) => {
    performance.mark("fastvlm:source-selected");
    setVideoSource({ type: "file", file });
    setAppState("loading");
  }, []);

  const handlePermissionGranted = useCallback((stream: MediaStream) => {
    performance.mark("fastvlm:source-selected");
    setVideoSource({ type: "webcam", stream });
    setAppState("loading");
  }, []);

  const handleLoadingComplete = useCallback(() => {
    setAppState("captioning");
  }, []);

  useEffect(() => {
    const video = videoRef.current;
    if (!video || !videoSource) return;

    if (videoSource.type === "webcam" && videoSource.stream) {
      video.srcObject = videoSource.stream;
      // A muted camera can decode while the model is still loading.
      void video.play().catch(console.error);
    } else if (videoSource.type === "file" && videoSource.file) {
      const url = URL.createObjectURL(videoSource.file);
      video.src = url;
      video.load();
      return () => URL.revokeObjectURL(url);
    }
  }, [videoSource]);

  useEffect(() => {
    if (appState === "captioning") void videoRef.current?.play().catch(console.error);
  }, [appState]);

  return (
    <div className="relative w-screen h-screen bg-black overflow-hidden">
      <video
        ref={videoRef}
        className={`absolute inset-0 w-full h-full object-cover ${
          appState === "captioning" ? "" : "hidden"
        }`}
        preload="auto"
        playsInline
        muted={videoSource?.type === "webcam"}
        loop={videoSource?.type === "file"}
      />

      {appState === "welcome" && <WelcomeScreen model={model} onModelChange={setModel} onStart={handleStart} />}
      {appState === "selecting-source" && (
        <VideoSourceSelector
          model={model}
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
        <LoadingScreen model={model} onComplete={handleLoadingComplete} />
      )}
      {appState === "captioning" && (
        <CaptioningView
          videoRef={videoRef}
          isVideoFile={videoSource?.type === "file"}
        />
      )}
    </div>
  );
}
