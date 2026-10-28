import { MATCH_LABELS, GLASS_COLORS } from "../constants";
import GlassContainer from "./GlassContainer";
import type { EmbeddingDevice, LabelScore } from "../types/embedding";

interface MatchResultsProps {
  scores: LabelScore[];
  isRunning?: boolean;
  error?: string | null;
  device?: EmbeddingDevice | null;
}

export default function MatchResults({ scores, isRunning, error, device }: MatchResultsProps) {
  const { color, label } = error
    ? { color: "bg-red-500", label: "ERROR" }
    : isRunning
      ? { color: "bg-green-500 animate-pulse", label: "RUNNING" }
      : { color: "bg-yellow-500 animate-pulse", label: "STOPPED" };

  // Image-text cosine similarities sit in a narrow band, so bars are relative to the best match
  const topScore = Math.max(...scores.map((s) => s.score), Number.EPSILON);

  return (
    <GlassContainer
      bgColor={error ? GLASS_COLORS.ERROR_BG : GLASS_COLORS.DEFAULT_BG}
      className={`w-[360px] rounded-2xl shadow-2xl ${error ? "border border-red-500/30" : ""}`}
    >
      <div className="p-5 text-white flex flex-col">
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-base font-semibold opacity-90">Best Matches</h3>
          <div className="flex items-center space-x-2">
            {device && <span className="text-xs opacity-50 uppercase">{device}</span>}
            <div className={`w-2 h-2 rounded-full ${color}`} />
            <span className="text-sm opacity-70">{label}</span>
          </div>
        </div>

        {error ? (
          <p className="text-sm text-red-300 leading-relaxed">{error}</p>
        ) : scores.length > 0 ? (
          <ul className="space-y-2">
            {scores.map(({ label: text, score }, index) => (
              <li key={text} className="space-y-1">
                <div className="flex items-center justify-between text-sm">
                  <span className={index === 0 ? "font-semibold" : "opacity-80"}>{text}</span>
                  <span className="opacity-60 tabular-nums">{score.toFixed(3)}</span>
                </div>
                <div className="w-full bg-gray-800/50 rounded-full h-1.5 overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-300 ${
                      index === 0 ? "bg-blue-400" : "bg-blue-500/50"
                    }`}
                    style={{ width: `${Math.max(0, score / topScore) * 100}%` }}
                  />
                </div>
              </li>
            ))}
          </ul>
        ) : (
          <div className="flex items-center justify-center w-full space-x-2 min-h-[4rem]">
            <div className="animate-spin rounded-full h-4 w-4 border border-blue-400 border-t-transparent" />
            <p className="text-sm opacity-80 italic">{MATCH_LABELS.fallbackMessage}</p>
          </div>
        )}
      </div>
    </GlassContainer>
  );
}
