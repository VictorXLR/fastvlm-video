const FIRST_REPORT_MAX_EDGE = 640;
const FIRST_REPORT_MAX_TOKENS = 64;
const FULL_REPORT_MAX_TOKENS = 512;

export function getReportBudget(width: number, height: number, quick: boolean) {
  if (width <= 0 || height <= 0) throw new Error("Video frame is not ready");
  const scale = quick ? Math.min(1, FIRST_REPORT_MAX_EDGE / Math.max(width, height)) : 1;
  return {
    width: Math.max(1, Math.round(width * scale)),
    height: Math.max(1, Math.round(height * scale)),
    maxNewTokens: quick ? FIRST_REPORT_MAX_TOKENS : FULL_REPORT_MAX_TOKENS,
  };
}

export function hasVideoFrame(video: HTMLVideoElement): boolean {
  return video.readyState >= 2 && video.videoWidth > 0 && video.videoHeight > 0;
}

/** Start on the first decoded frame, including a paused upload. */
export function waitForVideoFrame(video: HTMLVideoElement, signal: AbortSignal): Promise<boolean> {
  if (signal.aborted) return Promise.resolve(false);
  if (hasVideoFrame(video)) return Promise.resolve(true);

  return new Promise((resolve, reject) => {
    const events = ["loadeddata", "playing", "seeked", "resize"];
    const cleanup = () => {
      for (const event of events) video.removeEventListener(event, onFrame);
      video.removeEventListener("error", onError);
      signal.removeEventListener("abort", onAbort);
    };
    const onFrame = () => {
      if (!hasVideoFrame(video)) return;
      cleanup();
      resolve(true);
    };
    const onError = () => {
      cleanup();
      reject(new Error(video.error?.message || "Could not decode the video"));
    };
    const onAbort = () => {
      cleanup();
      resolve(false);
    };

    for (const event of events) video.addEventListener(event, onFrame);
    video.addEventListener("error", onError);
    signal.addEventListener("abort", onAbort, { once: true });
    if (video.error) onError();
    else onFrame();
  });
}
