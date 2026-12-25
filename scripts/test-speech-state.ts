import assert from "node:assert/strict";
import { mergeTranscript } from "../src/hooks/speechHelpers.ts";

// 1. Interim transcript replaces previous interim while preserving base
assert.equal(mergeTranscript("hello", "world"), "hello world");

// 2. Empty base returns trimmed interim
assert.equal(mergeTranscript("", "  hey riya  "), "hey riya");

// 3. Empty interim preserves base
assert.equal(mergeTranscript("existing text", "   "), "existing text");

console.log("test-speech-state: ALL PASSED");
