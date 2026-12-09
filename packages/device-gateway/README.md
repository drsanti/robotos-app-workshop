# Shared device gateway

Thin adapter over the approved, existing ROBOTOS TypeScript SDK. No alternate protocol or native SDK implementation. For initial maintainer setup use ROBOTOS_SDK_ENTRY and ROBOTOS_INTERFACES; public binary packaging is pending. The source-only package is consumed with tsx by each lab's separate Node process.

openSdk exposes explicit subscribe calls for four canonical topics. createTelemetry stores the latest real decoded messages; missing values are null, never invented. Board capabilities gate sensor data. Arrival timestamps are host clock, not MCU time; message-rate estimate is a five-second rolling count / 5. Recent/stale is a heuristic, not verified Zenoh presence. Data is last-known until new samples arrive. 5 Hz browser snapshots are intentionally decimated. Default is read-only; only lab 07 explicitly enables a narrow WaveCmd publisher. Finite low-amplitude tone and stop, 202 submitted (not ACK), no arbitrary command forwarding. Physical tests pending. Node lifecycle uses async close. Loopback-only server, exact HTTP Host / browser Origin, bounded WS clients and buffers.

Run the pure state tests from workspace root with `pnpm test` (or `node --test packages/device-gateway/test/telemetry.test.mjs`). Physical and SDK compatibility tests remain required.
