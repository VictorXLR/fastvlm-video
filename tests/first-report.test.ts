import assert from "node:assert/strict";
import test from "node:test";
import { getReportBudget, waitForVideoFrame } from "../src/utils/firstReport.ts";

test("the first default report reads at most 640px on the long edge and emits up to 64 tokens", () => {
  assert.deepEqual(getReportBudget(1920, 1080, true), { width: 640, height: 360, maxNewTokens: 64 });
  assert.deepEqual(getReportBudget(1080, 1920, true), { width: 360, height: 640, maxNewTokens: 64 });
  assert.deepEqual(getReportBudget(320, 240, true), { width: 320, height: 240, maxNewTokens: 64 });
  assert.deepEqual(getReportBudget(1, 12000, true), { width: 1, height: 640, maxNewTokens: 64 });
});

test("custom and subsequent reports keep the original image size and token cap", () => {
  assert.deepEqual(getReportBudget(1920, 1080, false), { width: 1920, height: 1080, maxNewTokens: 512 });
});

class VideoFixture extends EventTarget {
  videoWidth = 0;
  videoHeight = 0;
  readyState = 0;
  paused = true;
  error: { message: string } | null = null;

  get video() { return this as unknown as HTMLVideoElement; }
}

test("waits for a real decoded frame without requiring playback", async () => {
  const fixture = new VideoFixture();
  const pending = waitForVideoFrame(fixture.video, new AbortController().signal);
  fixture.readyState = 1;
  fixture.dispatchEvent(new Event("loadeddata"));
  fixture.readyState = 2;
  fixture.videoWidth = 640;
  fixture.videoHeight = 360;
  fixture.dispatchEvent(new Event("loadeddata"));
  assert.equal(await pending, true);
  assert.equal(fixture.paused, true);
  assert.equal(await waitForVideoFrame(fixture.video, new AbortController().signal), true);
});

test("waiting for a frame is cancellable", async () => {
  const fixture = new VideoFixture();
  const controller = new AbortController();
  const pending = waitForVideoFrame(fixture.video, controller.signal);
  controller.abort();
  assert.equal(await pending, false);
  assert.equal(await waitForVideoFrame(fixture.video, controller.signal), false);
});

test("decode errors stop waiting instead of leaving the app spinning", async () => {
  const fixture = new VideoFixture();
  const pending = waitForVideoFrame(fixture.video, new AbortController().signal);
  fixture.error = { message: "Unsupported video format" };
  fixture.dispatchEvent(new Event("error"));
  await assert.rejects(pending, /Unsupported video format/);
});
