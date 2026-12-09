import { test } from "node:test";
import assert from "node:assert/strict";
import { makeWaveCommand } from "../src/audio.mjs";
test("bounded tone and stop", () => {
  const command = makeWaveCommand({ action:"play", frequencyHz:440, amplitude:0.05, durationMs:200 });
  assert.equal(command.cycles,88);
  assert.equal(command.enable,true);
  assert.equal(makeWaveCommand({action:"stop"}).enable,false);
});
test("reject free-run, excessive amplitude, arbitrary fields, invalid frequencies and durations", () => {
  for (const bad of [
    {action:"play",frequencyHz:440,amplitude:0.05,durationMs:0},
    {action:"play",frequencyHz:440,amplitude:0.8,durationMs:200},
    {action:"play",frequencyHz:440,amplitude:0.05,durationMs:200,channel:1},
    {action:"play",frequencyHz:0,amplitude:0.05,durationMs:200},
    {action:"play",frequencyHz:440,amplitude:0.05,durationMs:501},
    {action:"stop",extra:true},
    null,
  ]) assert.throws(() => makeWaveCommand(bad));
});
