# 03 — WebSocket server

Both boards. Open folder and run pnpm dev. In a second terminal from this folder run pnpm client (repeat for a second client). Compare real snapshots with Inspector. Gateway emits bounded UI snapshots at 5 Hz, not raw sample frequency. Read shared server.ts to learn upgrade, broadcast, backpressure, disconnect. Modify client.ts to print an actual sensor value and distinguish waiting/stale. Stop clients and gateway before another lab. No physical test completed.
