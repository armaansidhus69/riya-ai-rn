import assert from "node:assert/strict";
import { mergeByUpdatedAt } from "../src/utils/syncHelpers.ts";

const local = [
  { id: "1", title: "Local newer", updatedAt: "2026-12-25T12:00:00.000Z" },
  { id: "2", title: "Local only", updatedAt: "2026-12-25T10:00:00.000Z" },
];

const remote = [
  { id: "1", title: "Remote older", updatedAt: "2026-12-25T11:00:00.000Z" },
  { id: "3", title: "Remote only", updatedAt: "2026-12-25T13:00:00.000Z" },
];

const merged = mergeByUpdatedAt(local, remote);
assert.equal(merged.length, 3);
assert.equal(merged.find((x) => x.id === "1")?.title, "Local newer");
assert.equal(merged.find((x) => x.id === "2")?.title, "Local only");
assert.equal(merged.find((x) => x.id === "3")?.title, "Remote only");

console.log("test-cloud-sync: ALL PASSED");
