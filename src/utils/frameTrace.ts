export type Phase = "capture" | "preprocess" | "generate" | "decode";
export type Marker = "firstToken" | "firstText";

export interface FrameTracer {
  startFrame(modelId: string): {
    startPhase(name: Phase): { end(): void };
    mark(name: Marker): void;
    end(outcome: "ok" | "error"): void;
  };
}

export function createFrameRecorder(now = () => performance.now()) {
  let snapshot: {
    modelId: string;
    outcome: "running" | "ok" | "error";
    total: number | null;
    timings: Partial<Record<Phase | Marker, number>>;
  } | null = null;
  const listeners = new Set<() => void>();
  const publish = (next: NonNullable<typeof snapshot>) => {
    snapshot = next;
    for (const listener of listeners) listener();
  };
  const tracer: FrameTracer = {
    startFrame(modelId) {
      const start = now();
      const timings: NonNullable<typeof snapshot>["timings"] = {};
      const update = (outcome: NonNullable<typeof snapshot>["outcome"], total: number | null) =>
        publish({ modelId, outcome, total, timings: { ...timings } });
      update("running", null);
      let ended = false;
      return {
        startPhase(name) {
          const phaseStart = now();
          return { end() {
            if (ended || timings[name] !== undefined) return;
            timings[name] = now() - phaseStart;
            update("running", null);
          } };
        },
        mark(name) {
          if (ended || timings[name] !== undefined) return;
          timings[name] = now() - start;
          update("running", null);
        },
        end(outcome) {
          if (ended) return;
          ended = true;
          update(outcome, now() - start);
        },
      };
    },
  };
  return {
    tracer,
    snapshot: () => snapshot,
    subscribe(listener: () => void) {
      listeners.add(listener);
      return () => { listeners.delete(listener); };
    },
  };
}
