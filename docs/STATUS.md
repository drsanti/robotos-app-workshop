# Status

All 18 workshop projects and `poc/reference-device-dashboard` are implemented, typechecked, built (`next build`), and verified with real hardware (`WS28P` and `ES3C28P` running `robotos-fw/0.4.1-rc1`, published to `robotos-firmware` commit `a6bdef6`).

| Phase | Status |
|---|---|
| P0 — reference POC & hardware verification | **PASS** — `BoardInfo`, `BatteryStatus`, `Imu` (`ws28p`), `AudioLevel` (`es3c28p`), `WaveCmd` (`0x83`), `CmdAck`, and `robotos ui --port 4789` verified on both physical boards |
| P1 — shared `device-gateway`, `doctor`, tests & lockfile | **PASS** — `pnpm run doctor` (6/6 PASS), `pnpm test` (5/5 PASS), `pnpm-lock.yaml` updated (`Node 24.19.0`, `pnpm 11.21.0`) |
| P2 — core labs `01`–`05`, `07`–`09`, `16` | **PASS** — all typecheck & `next build` PASS; `01` keepalive bug fixed (`setInterval` keepalive); `08` LED/LCD & `09` runtime params implemented |
| P3 — AI labs `10`–`12` | **PASS** — canonical `robotos.ai.v1.ClassificationEvent` (`ai.proto`) + `0x2E` (`MLEV` & `Envelope`) bridge support added in `robotos/serial-bridge`; verified live `0x2E` KWS/VAD events from `ES3C28P` (`COM5`) through gateway |
| P4 — advanced labs `06`, `13`–`15`, `17`–`18` | **PASS** — `06` visualizer, `13`–`15` SQLite (`node:sqlite` WAL mode), `17` health monitor, `18` deduplicated alert transitions; Capstone `15` hardware-verified (`LED`, `DrawCmd`, `SQLite`, `0x2E`, `CmdAck 0x90 rc=0`) |
| Student starter/solution split & 180-min dry run | Pending — current `projects/` contain runnable reference implementations with inline learning tasks |

## Verified Hardware & Software Baselines

- **Firmware (`robotos-fw/0.4.1-rc1`, `robotos-firmware` `a6bdef6`)**:
  - `ws28p` (`COM17`): `robotos_board.bin` SHA-256 `484910b249bd4d85caacfb062d80d3c2ba2d7da0bb9adc8eda75b59e7183a190`, `caps = 60` (`0x3c`)
  - `es3c28p` (`COM5`): `robotos_board.bin` SHA-256 `4754a9609383285656ade0b98e411e943b8a16936c2e64a0447188679041e0cd`, `caps = 51` (`0x33`)
- **Host toolchain**: Windows x64, Node.js `v24.19.0`, pnpm `11.21.0`, local `robotos` TS SDK (`sdk/typescript/dist/index.js`), `robotos_ffi.dll` (`dist/robotos-v0.3.0-windows-x64/lib/robotos_ffi.dll`), `serial-bridge.exe` (`target/release/serial-bridge.exe` with `0x2E` support).
- **Verified checks after final edit**:
  - `pnpm test`: 5/5 PASS (`ai-and-control.test.mjs`, `audio.test.mjs`, `telemetry.test.mjs`)
  - `pnpm -r --if-present typecheck`: 20/20 workspace packages PASS
  - `pnpm -r --if-present build`: all Next.js 16 projects PASS
  - Physical `WS28P` (`COM17`): `01-device-connection`, `16-system-inspector` + `robotos ui` (`HTTP 200`), `GET /api/device`, 2x WS clients, `POST /api/audio` (`HTTP 202`, `CmdAck 0x83 rc=0`)
  - Physical `ES3C28P` (`COM5`): `15-smart-device-management` (`status=recent`, live `0x2E` `aiModality=kws`, `POST /api/led` `HTTP 202`, `POST /api/draw` `HTTP 202`, `POST /api/log` SQLite `total=1 -> 0`, `CmdAck 0x90 rc=0`)
