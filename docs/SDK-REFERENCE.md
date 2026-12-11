# ROBOTOS Integration Contracts

Baseline: prebuilt reference firmware **`robotos-fw/0.4.1-rc1` (Protocol v3)** from the public [Firmware Workshop](https://github.com/drsanti/robotos-firmware-workshop) paired with the bundled host SDK and binaries in `.host-bundle`. Do not assume older host or firmware releases match the current protocol.

- **TypeScript SDK** (`.host-bundle/sdk/index.js`): `Node`, `createSubscriber`, `createPublisher`, `onMessage`, `recv` (mutually exclusive with `onMessage`), `async close`; native `robotos_ffi` via `koffi`; `protobufjs` `Type` loaded from bundled `.proto` files in `.host-bundle/interfaces`.
- **Board examples** (via `@robotos-workshop/device-gateway`): telemetry subscription (`BoardInfo`, `BatteryStatus`, `Imu`, `AudioLevel`), bounded actuation (`WaveCmd`, LED/LCD), `ParamCmd`/`ParamEvent`, and `0x2E` `ClassificationEvent`.
- **Bridge** (`.host-bundle/bin/serial-bridge`): UART-to-mesh bridge (`--port auto --baud 921600 --robot-id 01 --cmd-topic all`).
- **Inspector** (`.host-bundle/bin/robotos`): read-only HTTP/SSE UI via `robotos ui --port 4789`; terminal diagnostics via `robotos doctor`.
- **Web SDK** (optional): direct browser Web Serial/BLE demonstration, not the primary full-stack path.

| Topic example (robot ID configurable) | Purpose |
|---|---|
| /robot/01/sys/board | BoardInfo |
| /robot/01/sensor/battery | BatteryStatus |
| /robot/01/net/wifi | WifiStatus |
| /robot/01/sensor/imu | Imu |
| /robot/01/audio/mic/level | Microphone level |
| /robot/01/audio/mic/pcm | PCM, optional privacy-conscious demo |
| /robot/01/input/touch | TouchEvent |
| /robot/01/effect/wave/cmd | WaveCmd |
| /robot/01/actuator/led/fx | LedFx, ES3C28P only |
| /robot/01/param/cmd and /robot/01/param/event | ParamCmd/ParamEvent |
| /robot/01/cmd/ack | CmdAck |

Use exact schema types from pinned interfaces, not invented protobufs. Verify LCD, button, parameters and command ACK on actual reference firmware. WS28P has no mic/RGB; ES3C28P has no IMU. Unsupported data must not show as live.

Example bridge startup (instructor/agent validates exact binary and flags):
```sh
ROBOTOS_LISTEN=tcp/127.0.0.1:7447 serial-bridge --port auto --baud 921600 --robot-id 01 --cmd-topic all
```
Separate app/CLI process sets ROBOTOS_CONNECT=tcp/127.0.0.1:7447 and unsets ROBOTOS_LISTEN; verify liveliness/client mode and disable unnecessary multicast. Supply equivalent PowerShell/cross-platform scripts. One serial owner only, no competing Studio or Web Serial session.

## AI integration blocker

Workshop 1 status now reports 32/32 builds and hardware boot walkthroughs; trained four-class IMU (idle/shake/circle/lift) and four-class KWS (red/green/blue/_background) were tested on workshop apps; 2/3/5-class variants are deterministic fixtures. The same report describes canonical ClassificationEvent (0x2E) in Project 20 decoded via direct host monitor. This is not proof that the *reference preview image* emits the same events through serial-bridge to the TS SDK. At inspected bridge revision no explicit 0x2E ClassificationEvent route was found; verify live contract and add only necessary canonical adapter upstream if missing. Verify actual model identity on each fresh reference board; manifest/status discrepancies and persistent model provisioning must be resolved. Do not flash Project 20 or start another serial reader as a workaround. Prefer existing RTM2/RIMU/native reference outputs where supported, normalize verified event fields with explicit missing-field semantics. Document unavailable scores/latency. No hardcoded class count or fabricated confidence. Coordinate firmware agent only for actual blockers and keep a single common reference image for both workshops.

## Distribution

Public robotos release v0.3.0 inspected with macOS arm64 host archive; do not assume current Windows/macOS/Linux builds or npm publication. Produce approved matching native SDK, serial-bridge and CLI builds for the supported host matrix; include hashes and licenses and verify from public-only checkout.
