import GlassContainer from "./GlassContainer";
import GlassButton from "./GlassButton";
import { GLASS_COLORS } from "../constants";

interface FaceDistanceDisplayProps {
  distanceCM: number | null;
  isEnabled: boolean;
  isReady: boolean;
  initError: string | null;
  onToggle: () => void;
}

export default function FaceDistanceDisplay({
  distanceCM,
  isEnabled,
  isReady,
  initError,
  onToggle,
}: FaceDistanceDisplayProps) {
  const getDisplayColor = () => {
    if (initError) return "bg-red-500";
    if (!isEnabled) return "bg-yellow-500";
    if (distanceCM !== null && distanceCM > 0) {
      if (distanceCM < 30) return "bg-green-500";
      if (distanceCM < 70) return "bg-yellow-500";
      return "bg-red-500";
    }
    return "bg-gray-500";
  };

  const getDisplayLabel = () => {
    if (initError) return "ERROR";
    if (!isEnabled) return "TRACKING OFF";
    if (distanceCM !== null && distanceCM > 0) return `${Math.round(distanceCM)} cm`;
    if (isReady) return "SEARCHING...";
    return "NOT READY";
  };

  const getDisplayMessage = () => {
    if (initError) return "Failed to initialize face tracking. Please refresh and try again.";
    if (!isEnabled) return "Face tracking is disabled. Click button to enable.";
    if (distanceCM !== null && distanceCM > 0) {
      const distance = Math.round(distanceCM);
      if (distance < 30) return "You are close to the camera. Step back slightly for better accuracy.";
      if (distance > 100) return "You are too far from the camera. Move closer.";
      return "Face detected. Maintaining tracking.";
    }
    if (isReady) return "Click the button to enable face tracking.";
    return "Loading face tracking model...";
  };

  const displayColor = getDisplayColor();
  const displayLabel = getDisplayLabel();
  const displayMessage = getDisplayMessage();

  return (
    <GlassContainer
      bgColor={GLASS_COLORS.DEFAULT_BG}
      className="w-64 rounded-2xl shadow-2xl hover:scale-105 transition-transform duration-200"
    >
      <div className="p-5 text-white flex flex-col h-full">
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-base font-semibold opacity-90">Face Distance</h3>
          <div className="flex items-center space-x-2">
            <div className={`w-2 h-2 rounded-full ${displayColor}`} />
            <span className="text-sm opacity-70">{displayLabel}</span>
          </div>
        </div>

        <div className="min-h-[4rem] flex flex-col mb-3">
          <div className={`text-sm opacity-85 leading-relaxed flex-1 ${initError ? "text-red-300" : ""}`}>
            <span>{displayMessage}</span>
          </div>
        </div>

        <GlassButton
          onClick={onToggle}
          disabled={!isReady || !!initError}
          className="w-full"
        >
          {isEnabled ? "Disable Tracking" : "Enable Tracking"}
        </GlassButton>
      </div>
    </GlassContainer>
  );
}