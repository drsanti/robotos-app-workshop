# Existing ROBOTOS integration contracts

Baseline inspected: [robotos commit 06cbaf6](https://github.com/drsanti/robotos/tree/06cbaf653c945c002ee84f2c070719a6f12bb9c9), [Firmware Workshop commit a4a1c79](https://github.com/drsanti/robotos-firmware-workshop/tree/a4a1c795bd4e5ae04f22556ebe8634d45a0af1cf). Recheck actual approved revisions at implementation. Do not assume latest public host release matches the current firmware.

- [TypeScript SDK](https://github.com/drsanti/robotos/tree/master/sdk/typescript): package name robotos, Node, createSubscriber, createPublisher, onMessage, recv (mutually exclusive with onMessage), async close; native librobotos_ffi via koffi; protobufjs Type loaded from canonical .proto.
- [Board examples](https://github.com/drsanti/robotos/tree/master/sdk/typescript/examples): board_watch, caps_probe, imu_watch, touch_watch, wave_play, led_fx, param_getset, mic_dump, sfx_compose.
- [Bridge](https://github.com/drsanti/robotos/blob/master/serial-bridge/src/main.rs), [serial contract](https://github.com/drsanti/robotos/blob/master/docs/embedded/serial-bridge-spec.md).
- [Inspector](https://github.com/drsanti/robotos/blob/master/docs/ui/inspector-design.md): existing read-only HTTP/SSE UI, CLI `robotos ui --port 4789`; terminal diagnostics `robotos doctor`. Not `doctor --web`.
- [Web SDK](https://github.com/drsanti/robotos/tree/master/sdk/web): optional demonstration of direct browser Web Serial/BLE, not primary full-stack path.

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
