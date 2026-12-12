import { useEffect } from "react";
import { useVLMContext } from "../context/useVLMContext";
import GlassContainer from "./GlassContainer";
import { GLASS_COLORS } from "../constants";
import type { ModelPreset } from "../constants/models";

interface LoadingScreenProps {
  model: ModelPreset;
  onComplete: () => void;
}

export default function LoadingScreen({ model, onComplete }: LoadingScreenProps) {
  const { isLoaded, error, loadingStep } = useVLMContext();

  useEffect(() => {
    if (isLoaded) onComplete();
  }, [isLoaded, onComplete]);

  return (
    <div className="absolute inset-0 text-white flex items-center justify-center p-8" style={{ opacity: 1 }}>
      <GlassContainer
        className="max-w-md w-full rounded-3xl shadow-2xl"
        bgColor={error ? GLASS_COLORS.ERROR_BG : GLASS_COLORS.DEFAULT_BG}
      >
        <div className="p-8 text-center space-y-8">
          <div className="space-y-4">
            <div className="w-16 h-16 mx-auto">
              {error ? (
                <div className="w-16 h-16 rounded-full bg-red-500/20 flex items-center justify-center">
                  <svg className="w-8 h-8 text-red-400" fill="currentColor" viewBox="0 0 20 20">
                    <path
                      fillRule="evenodd"
                      d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z"
                      clipRule="evenodd"
                    />
                  </svg>
                </div>
              ) : (
                <div className="animate-spin rounded-full h-16 w-16 border-4 border-blue-500 border-t-transparent"></div>
              )}
            </div>

            <h2 className="text-2xl font-bold text-gray-100">{error ? "Loading Failed" : "Loading " + model.label}</h2>

            <p className={`${error ? "text-red-400" : "text-gray-400"}`} aria-live="polite">{error ?? loadingStep}</p>
          </div>

          {error && (
            <div className="mt-4">
              <button
                onClick={() => window.location.reload()}
                className="px-6 py-2 bg-red-600 hover:bg-red-700 rounded-lg text-white font-medium transition-colors"
              >
                Reload Page
              </button>
            </div>
          )}
        </div>
      </GlassContainer>
    </div>
  );
}
