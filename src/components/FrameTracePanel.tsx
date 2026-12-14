import { useSyncExternalStore } from "react";
import type { createFrameRecorder } from "../utils/frameTrace";

const PHASES = ["capture", "preprocess", "generate", "decode"] as const;
const formatMs = (ms?: number | null) => ms == null ? "Unavailable" : ms.toFixed(1) + " ms";

export function FrameTracePanel({ recorder }: { recorder: ReturnType<typeof createFrameRecorder> }) {
  const frame = useSyncExternalStore(recorder.subscribe, recorder.snapshot);
  return (
    <aside aria-label="X-Ray frame timings" className="fixed bottom-3 right-3 z-50 pointer-events-none rounded-lg bg-black/90 p-3 text-xs text-white">
      <h2 className="font-semibold">X-Ray · Frame timings</h2>
      <p>Host elapsed time, not GPU kernel time.</p>
      {!frame ? <p>Waiting for a captioned frame.</p> : <>
        <p>{frame.modelId} · {frame.outcome}</p>
        <dl>
          {PHASES.map((phase) => <div key={phase}><dt className="inline">{phase}: </dt><dd className="inline">{formatMs(frame.timings[phase])}</dd></div>)}
          <div><dt className="inline">First generated token: </dt><dd className="inline">{formatMs(frame.timings.firstToken)}</dd></div>
          <div><dt className="inline">First streamed text: </dt><dd className="inline">{formatMs(frame.timings.firstText)}</dd></div>
          <div><dt className="inline">Total: </dt><dd className="inline">{formatMs(frame.total)}</dd></div>
        </dl>
        <p>Coverage: {PHASES.filter((phase) => frame.timings[phase] !== undefined).length}/4 phases.</p>
      </>}
    </aside>
  );
}
