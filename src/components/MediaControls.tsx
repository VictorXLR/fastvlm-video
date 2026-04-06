import { useState, useEffect, useCallback } from "react";
import GlassButton from "./GlassButton";
import GlassContainer from "./GlassContainer";
import { useFaceDistance } from "../context/useFaceDistance";
import { GLASS_COLORS } from "../constants";

interface MediaControlsProps {
  videoRef: React.RefObject<HTMLVideoElement | null>;
  isRunning: boolean;
  onToggleRunning: () => void;
  error?: string | null;
  isVideoFile?: boolean;
}

export default function MediaControls({
  videoRef,
  isRunning,
  onToggleRunning,
  error,
  isVideoFile = false,
}: MediaControlsProps) {
  const {
    isEnabled: isFaceDistanceEnabled,
    distanceCM,
    toggle: toggleFaceDistance,
  } = useFaceDistance();
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volume, setVolume] = useState(1);
  const [isMuted, setIsMuted] = useState(false);

  const hasError = Boolean(error);
  const [statusText, statusColor, containerBgColor] = hasError
    ? ["Error", "bg-red-500", GLASS_COLORS.ERROR_BG]
    : isRunning
      ? ["Live", "bg-green-500 animate-pulse", GLASS_COLORS.DEFAULT_BG]
      : ["Paused", "bg-red-500", GLASS_COLORS.DEFAULT_BG];

  useEffect(() => {
    const video = videoRef.current;
    if (!video || !isVideoFile) return;

    const updateTime = () => setCurrentTime(video.currentTime);
    const updateDuration = () => setDuration(video.duration);
    const updatePlayState = () => setIsPlaying(!video.paused);

    video.addEventListener("timeupdate", updateTime);
    video.addEventListener("loadedmetadata", updateDuration);
    video.addEventListener("durationchange", updateDuration);
    video.addEventListener("play", updatePlayState);
    video.addEventListener("pause", updatePlayState);

    // Initialize state
    if (video.duration) setDuration(video.duration);
    setIsPlaying(!video.paused);

    return () => {
      video.removeEventListener("timeupdate", updateTime);
      video.removeEventListener("loadedmetadata", updateDuration);
      video.removeEventListener("durationchange", updateDuration);
      video.removeEventListener("play", updatePlayState);
      video.removeEventListener("pause", updatePlayState);
    };
  }, [videoRef, isVideoFile]);

  const handlePlayPause = useCallback(() => {
    const video = videoRef.current;
    if (!video) return;

    if (video.paused) {
      video.play().catch((err) => console.error("Error playing video:", err));
    } else {
      video.pause();
    }
  }, [videoRef]);

  const handleStop = useCallback(() => {
    const video = videoRef.current;
    if (!video) return;

    video.pause();
    video.currentTime = 0;
  }, [videoRef]);

  const handleSeek = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const video = videoRef.current;
      if (!video) return;

      const time = parseFloat(e.target.value);
      video.currentTime = time;
      setCurrentTime(time);
    },
    [videoRef],
  );

  const handleVolumeChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const video = videoRef.current;
      if (!video) return;

      const newVolume = parseFloat(e.target.value);
      video.volume = newVolume;
      setVolume(newVolume);
      setIsMuted(newVolume === 0);
    },
    [videoRef],
  );

  const handleToggleMute = useCallback(() => {
    const video = videoRef.current;
    if (!video) return;

    if (isMuted) {
      video.volume = volume || 0.5;
      setVolume(volume || 0.5);
      setIsMuted(false);
    } else {
      video.volume = 0;
      setIsMuted(true);
    }
  }, [videoRef, isMuted, volume]);

  const formatTime = (seconds: number) => {
    if (isNaN(seconds) || !isFinite(seconds)) return "0:00";
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs.toString().padStart(2, "0")}`;
  };

  return (
    <>
      {/* Control buttons - positioned absolutely over the video */}
      <div className="absolute top-4 right-4 flex space-x-2 z-20">
        {isFaceDistanceEnabled && distanceCM != null && (
          <GlassContainer
            className="px-3 py-2 rounded-lg"
            aria-label={`Face distance: ${distanceCM.toFixed(0)} cm`}
          >
            <span className="text-white text-sm font-mono">
              {distanceCM.toFixed(0)} cm
            </span>
          </GlassContainer>
        )}
        <GlassButton
          onClick={toggleFaceDistance}
          aria-label={
            isFaceDistanceEnabled
              ? "Disable face distance"
              : "Enable face distance"
          }
        >
          {isFaceDistanceEnabled ? "Hide Distance" : "Show Distance"}
        </GlassButton>
        <GlassButton
          onClick={onToggleRunning}
          aria-label={isRunning ? "Pause captioning" : "Resume captioning"}
        >
          {isRunning ? "Pause Captioning" : "Resume Captioning"}
        </GlassButton>
      </div>

      {/* Status indicator with glass morphism */}
      <div className="absolute top-4 left-4 z-20">
        <GlassContainer
          bgColor={containerBgColor}
          className="px-3 py-2 rounded-lg"
          role="status"
          aria-label={`Caption status: ${statusText}`}
        >
          <div className="flex items-center space-x-2">
            <div className={`w-2 h-2 rounded-full ${statusColor}`} />
            <span className="text-white text-sm font-medium">{statusText}</span>
          </div>
        </GlassContainer>
      </div>

      {/* Video Controls - only show for video files */}
      {isVideoFile && (
        <div className="absolute bottom-4 left-4 right-4 z-20">
          <GlassContainer className="rounded-xl shadow-2xl p-4">
            <div className="space-y-3">
              {/* Seek Bar */}
              <div className="flex items-center space-x-3">
                <span className="text-white text-xs font-mono w-12 text-right">
                  {formatTime(currentTime)}
                </span>
                <input
                  type="range"
                  min="0"
                  max={duration || 0}
                  value={currentTime}
                  onChange={handleSeek}
                  className="flex-1 h-2 bg-gray-700 rounded-lg appearance-none cursor-pointer"
                  style={{
                    background: `linear-gradient(to right, #3b82f6 0%, #3b82f6 ${(currentTime / duration) * 100}%, #374151 ${(currentTime / duration) * 100}%, #374151 100%)`,
                  }}
                  aria-label="Video seek bar"
                />
                <span className="text-white text-xs font-mono w-12">
                  {formatTime(duration)}
                </span>
              </div>

              {/* Control Buttons Row */}
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-2">
                  {/* Play/Pause Button */}
                  <GlassButton
                    onClick={handlePlayPause}
                    className="px-4 py-2"
                    aria-label={isPlaying ? "Pause" : "Play"}
                  >
                    {isPlaying ? (
                      <svg
                        className="w-4 h-4"
                        fill="currentColor"
                        viewBox="0 0 20 20"
                      >
                        <path
                          fillRule="evenodd"
                          d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zM7 8a1 1 0 012 0v4a1 1 0 11-2 0V8zm5-1a1 1 0 00-1 1v4a1 1 0 102 0V8a1 1 0 00-1-1z"
                          clipRule="evenodd"
                        />
                      </svg>
                    ) : (
                      <svg
                        className="w-4 h-4"
                        fill="currentColor"
                        viewBox="0 0 20 20"
                      >
                        <path
                          fillRule="evenodd"
                          d="M10 18a8 8 0 100-16 8 8 0 000 16zM9.555 7.168A1 1 0 008 8v4a1 1 0 001.555.832l3-2a1 1 0 000-1.664l-3-2z"
                          clipRule="evenodd"
                        />
                      </svg>
                    )}
                  </GlassButton>

                  {/* Stop Button */}
                  <GlassButton
                    onClick={handleStop}
                    className="px-4 py-2"
                    aria-label="Stop"
                  >
                    <svg
                      className="w-4 h-4"
                      fill="currentColor"
                      viewBox="0 0 20 20"
                    >
                      <path
                        fillRule="evenodd"
                        d="M10 18a8 8 0 100-16 8 8 0 000 16zM8 7a1 1 0 00-1 1v4a1 1 0 001 1h4a1 1 0 001-1V8a1 1 0 00-1-1H8z"
                        clipRule="evenodd"
                      />
                    </svg>
                  </GlassButton>
                </div>

                {/* Volume Control */}
                <div className="flex items-center space-x-2">
                  <GlassButton
                    onClick={handleToggleMute}
                    className="px-3 py-2"
                    aria-label={isMuted ? "Unmute" : "Mute"}
                  >
                    {isMuted || volume === 0 ? (
                      <svg
                        className="w-4 h-4"
                        fill="currentColor"
                        viewBox="0 0 20 20"
                      >
                        <path
                          fillRule="evenodd"
                          d="M9.383 3.076A1 1 0 0110 4v12a1 1 0 01-1.707.707L4.586 13H2a1 1 0 01-1-1V8a1 1 0 011-1h2.586l3.707-3.707a1 1 0 011.09-.217zM12.293 7.293a1 1 0 011.414 0L15 8.586l1.293-1.293a1 1 0 111.414 1.414L16.414 10l1.293 1.293a1 1 0 01-1.414 1.414L15 11.414l-1.293 1.293a1 1 0 01-1.414-1.414L13.586 10l-1.293-1.293a1 1 0 010-1.414z"
                          clipRule="evenodd"
                        />
                      </svg>
                    ) : volume < 0.5 ? (
                      <svg
                        className="w-4 h-4"
                        fill="currentColor"
                        viewBox="0 0 20 20"
                      >
                        <path
                          fillRule="evenodd"
                          d="M9.383 3.076A1 1 0 0110 4v12a1 1 0 01-1.707.707L4.586 13H2a1 1 0 01-1-1V8a1 1 0 011-1h2.586l3.707-3.707a1 1 0 011.09-.217zM14.657 2.929a1 1 0 011.414 0A9.972 9.972 0 0118 10a9.972 9.972 0 01-1.929 5.071 1 1 0 01-1.414-1.414A7.971 7.971 0 0016 10c0-1.636-.494-3.156-1.343-4.414a1 1 0 010-1.414z"
                          clipRule="evenodd"
                        />
                      </svg>
                    ) : (
                      <svg
                        className="w-4 h-4"
                        fill="currentColor"
                        viewBox="0 0 20 20"
                      >
                        <path
                          fillRule="evenodd"
                          d="M9.383 3.076A1 1 0 0110 4v12a1 1 0 01-1.707.707L4.586 13H2a1 1 0 01-1-1V8a1 1 0 011-1h2.586l3.707-3.707a1 1 0 011.09-.217zM14.657 2.929a1 1 0 011.414 0A9.972 9.972 0 0118 10a9.972 9.972 0 01-1.929 5.071 1 1 0 01-1.414-1.414A7.971 7.971 0 0016 10c0-1.636-.494-3.156-1.343-4.414a1 1 0 010-1.414zm-2.829 2.828a1 1 0 011.415 0A5.983 5.983 0 0114 10a5.984 5.984 0 01-.757 2.929 1 1 0 01-1.414-1.414A3.983 3.983 0 0012 10a3.983 3.983 0 00-.172-1.172 1 1 0 010-1.414z"
                          clipRule="evenodd"
                        />
                      </svg>
                    )}
                  </GlassButton>
                  <input
                    type="range"
                    min="0"
                    max="1"
                    step="0.01"
                    value={isMuted ? 0 : volume}
                    onChange={handleVolumeChange}
                    className="w-20 h-2 bg-gray-700 rounded-lg appearance-none cursor-pointer"
                    style={{
                      background: `linear-gradient(to right, #3b82f6 0%, #3b82f6 ${(isMuted ? 0 : volume) * 100}%, #374151 ${(isMuted ? 0 : volume) * 100}%, #374151 100%)`,
                    }}
                    aria-label="Volume control"
                  />
                </div>
              </div>
            </div>
          </GlassContainer>
        </div>
      )}
    </>
  );
}
