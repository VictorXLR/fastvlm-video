import { useState, useEffect } from "react";
import { EMBEDDING, MATCH_LABELS } from "../constants";
import GlassContainer from "./GlassContainer";

interface LabelInputProps {
  onLabelsChange: (labels: string[]) => void;
  defaultLabels?: readonly string[];
}

function parseLabels(text: string): string[] {
  return [...new Set(text.split("\n").map((l) => l.trim()).filter(Boolean))];
}

export default function LabelInput({ onLabelsChange, defaultLabels = MATCH_LABELS.defaults }: LabelInputProps) {
  const [text, setText] = useState(defaultLabels.join("\n"));

  // Debounced so partially typed labels are not embedded on every keystroke
  useEffect(() => {
    const timeout = setTimeout(() => onLabelsChange(parseLabels(text)), EMBEDDING.LABEL_DEBOUNCE);
    return () => clearTimeout(timeout);
  }, [text, onLabelsChange]);

  return (
    <div className="w-[420px]">
      <GlassContainer className="rounded-2xl shadow-2xl">
        <div className="p-5 text-white space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-semibold opacity-90">Labels</h3>
            <span className="text-xs opacity-60">one per line</span>
          </div>
          <textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            className="w-full py-3 px-4 rounded-xl text-white text-sm border resize-none focus:outline-none"
            style={{
              background: "rgba(0, 0, 0, 0.2)",
              borderColor: "rgba(255, 255, 255, 0.1)",
            }}
            placeholder={MATCH_LABELS.placeholder}
            rows={6}
            aria-label="Labels to match against the video"
          />
        </div>
      </GlassContainer>
    </div>
  );
}
