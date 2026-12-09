import { test } from "node:test";
import assert from "node:assert/strict";
import { createAlertTracker } from "../../../projects/18-system-observability/lib/alerts.ts";

test("alert tracker deduplicates active alerts and logs recovery transitions", () => {
  const tracker = createAlertTracker();
  const s1 = tracker.evaluate({ connected: false, status: null, batteryPct: null, now: 1000 });
  assert.equal(s1.active.length, 1);
  assert.equal(s1.active[0].code, "gateway_disconnected");
  assert.equal(s1.log.length, 1);

  // Repeated disconnect does not duplicate log entry
  const s2 = tracker.evaluate({ connected: false, status: null, batteryPct: null, now: 2000 });
  assert.equal(s2.active.length, 1);
  assert.equal(s2.log.length, 1);

  // Stale + low battery while connected (also resolves gateway_disconnected)
  const s3 = tracker.evaluate({ connected: true, status: "stale", batteryPct: 15, now: 3000 });
  assert.deepEqual(s3.active.map(a => a.code).sort(), ["low_battery", "telemetry_stale"]);
  assert.ok(s3.log.some(e => e.code === "telemetry_stale" && e.state === "active"));
  assert.ok(s3.log.some(e => e.code === "gateway_disconnected" && e.state === "resolved"));

  // Recovery clears active alerts and logs resolved transitions
  const s4 = tracker.evaluate({ connected: true, status: "recent", batteryPct: 80, now: 4000 });
  assert.equal(s4.active.length, 0);
  assert.ok(s4.log.some(e => e.code === "telemetry_stale" && e.state === "resolved"));
  assert.ok(s4.log.some(e => e.code === "low_battery" && e.state === "resolved"));
});
