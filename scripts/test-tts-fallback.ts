import assert from "node:assert/strict";
import { cleanTtsText, speakWithFallback } from "../src/utils/ttsHelpers.ts";

// 1. cleanTtsText strips markdown code blocks, links, and formatting
assert.equal(
  cleanTtsText("Hello **world**! See [docs](https://example.com) ```js\ncode\n```"),
  "Hello world! See docs"
);

// 2. Empty text skips both neural and fallback
let called = false;
await speakWithFallback("   ", async () => { called = true; return true; }, async () => { called = true; });
assert.equal(called, false);

// 3. Neural TTS failure triggers expo-speech fallback
let fallbackUsed = false;
await speakWithFallback(
  "Hi Riya",
  async () => { throw new Error("Network down"); },
  async () => { fallbackUsed = true; }
);
assert.equal(fallbackUsed, true);

// 4. Neural TTS success does NOT trigger fallback
let fallbackOnSuccess = false;
await speakWithFallback(
  "Hi Riya",
  async () => true,
  async () => { fallbackOnSuccess = true; }
);
assert.equal(fallbackOnSuccess, false);

console.log("test-tts-fallback: ALL PASSED");
