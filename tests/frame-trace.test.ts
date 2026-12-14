import { test } from "node:test";
import assert from "node:assert/strict";
import { createFrameRecorder } from "../src/utils/frameTrace.ts";

test("frame tracing reports first token, visible text and nested wall time independently", () => {
  let ms = 0;
  const recorder = createFrameRecorder(() => ms);
  const frame = recorder.tracer.startFrame("fixture");
  const capture = frame.startPhase("capture");
  ms = 2;
  capture.end();
  const generation = frame.startPhase("generate");
  ms = 5;
  frame.mark("firstToken");
  ms = 7;
  frame.mark("firstToken");
  frame.mark("firstText");
  ms = 9;
  generation.end();
  frame.end("ok");
  assert.deepEqual(recorder.snapshot(), {
    modelId: "fixture", outcome: "ok", total: 9,
    timings: { capture: 2, generate: 7, firstToken: 5, firstText: 7 },
  });
});

test("failed or callback-free frame does not invent token timing", () => {
  const recorder = createFrameRecorder(() => 0);
  recorder.tracer.startFrame("fixture").end("error");
  assert.equal(recorder.snapshot()?.timings.firstToken, undefined);
  assert.equal(recorder.snapshot()?.outcome, "error");
});
