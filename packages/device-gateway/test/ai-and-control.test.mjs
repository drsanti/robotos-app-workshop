import { test } from "node:test";
import assert from "node:assert/strict";
import { createTelemetry } from "../src/state.mjs";

test("ingests AI events, LED shadow, ParamEvent, and CmdAck with board-switch reset", () => {
  let now = 2000;
  const state = createTelemetry(() => now);
  state.ingest("board", { uuid: "es3-1", hwModel: "es3c28p", caps: 51 });
  state.ingest("ai", {
    modelId: "mlev_profile_2",
    modelVersion: "v2",
    generation: 1,
    modality: 2,
    kind: 3,
    classId: "0",
    className: "red",
    score: 0.91,
    inferUs: 12000,
    scores: [0.91, 0.05, 0.04]
  });
  state.ingest("ledState", { r: 0, g: 255, b: 128 });
  state.ingest("paramEvent", { name: "mic.gain", value: "75", type: "i64", rc: 0, revision: 3 });
  state.ingest("cmdAck", { msgType: 0x8e, reqSeq: 1, rc: 0, detail: "ok" });

  const snap = state.snapshot();
  assert.equal(snap.ai?.modality, "kws");
  assert.equal(snap.ai?.kind, "recognition");
  assert.equal(snap.ai?.className, "red");
  assert.equal(snap.aiHistory.length, 1);
  assert.deepEqual([snap.led?.r, snap.led?.g, snap.led?.b], [0, 255, 128]);
  assert.equal(snap.params["mic.gain"]?.value, "75");
  assert.equal(snap.lastAck?.msgType, 0x8e);

  // Switching board UUID resets per-board state
  state.ingest("board", { uuid: "ws28-1", hwModel: "ws28p", caps: 60 });
  const next = state.snapshot();
  assert.equal(next.ai, null);
  assert.equal(next.aiHistory.length, 0);
  assert.equal(next.led, null);
  assert.equal(next.lastAck, null);
  assert.deepEqual(next.params, {});
});
