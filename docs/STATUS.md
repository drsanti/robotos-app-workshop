# Status

All 18 workshop projects (`projects/` starters + `solutions/` complete reference implementations) and `poc/reference-device-dashboard` are implemented, typechecked, built (`next build`), and verified against physical `WS28P` and `ES3C28P` boards running `robotos-fw/0.4.1-rc1`.

| Phase | Status |
|---|---|
| P0 — reference POC & hardware verification | **PASS** — `BoardInfo`, `BatteryStatus`, `Imu` (`ws28p`), `AudioLevel` (`es3c28p`), `WaveCmd` (`0x83`), `CmdAck`, and `robotos ui --port 4789` verified on both physical boards |
| P1 — shared `device-gateway`, `doctor`, tests & lockfile | **PASS** — `pnpm run doctor` (6/6 PASS against clean-room `.host-bundle`), `pnpm test` (6/6 PASS), `pnpm-lock.yaml` updated (`Node 24.19.0`, `pnpm 11.21.0`) |
| P2 — core labs `01`–`05`, `07`–`09`, `16` | **PASS** — `solutions/` complete + `projects/` starters (`01`, `02`, `04`, `07`); `09` `ParamCmd`/`ParamEvent` (`mic.gain=75`) verified on `ES3C28P` |
| P3 — AI labs `10`–`12` | **PASS** — `ai.proto` (`robotos.ai.v1.ClassificationEvent`) and `0x2E` `MLEV`/`Envelope` decoder in `serial-bridge`; verified live `0x2E` KWS/VAD events from `ES3C28P` (`COM5`) |
| P4 — advanced labs `06`, `13`–`15`, `17`–`18` | **PASS** — `06` visualizer, `13`–`15` SQLite (`node:sqlite` WAL mode), `17` health monitor, `18` deduplicated alert transitions (`alerts.test.mjs` PASS); Capstone `15` (`ES3C28P`) & Analytics `14` (`WS28P`) hardware-verified |
| P5 — starter/solution split & clean-room packager | **PASS** — `projects/` (guided `TODO(student)` starters for `01`, `02`, `04`, `07`, `10`, `11`, `15` + self-study labs) and `solutions/` (`@robotos-workshop/sol-*` for all 18 projects); `tools/package-host-bundle.ps1` generates portable `.host-bundle` (254 files + `SHA256SUMS.json`) |

## Verified Hardware & Software Baselines

- **Protocol & Host Baseline**:
  - Prebuilt reference firmware: `robotos-fw/0.4.1-rc1` (Protocol `v3`) for `ws28p` & `es3c28p`
  - Bundled host runtime (`.host-bundle`): `sdk/index.js`, `interfaces/robotos/ai/v1/ai.proto`, `serial-bridge` (`0x2E` decoder), and `robotos` CLI (`robotos ui`)
- **Firmware (`robotos-fw/0.4.1-rc1`)**:
  - `ws28p` (`COM17`): `robotos_board.bin` SHA-256 `484910b249bd4d85caacfb062d80d3c2ba2d7da0bb9adc8eda75b59e7183a190`, `caps = 60` (`0x3c`)
  - `es3c28p` (`COM5`): `robotos_board.bin` SHA-256 `4754a9609383285656ade0b98e411e943b8a16936c2e64a0447188679041e0cd`, `caps = 51` (`0x33`)
- **Verified checks**:
  - `pnpm test`: 6/6 PASS (`telemetry.test.mjs`, `audio.test.mjs`, `ai-and-control.test.mjs`, `alerts.test.mjs`)
  - `pnpm -r --if-present typecheck` & `pnpm -r --if-present build`: 38/38 buildable packages (`poc/*`, `projects/*`, `solutions/*`) PASS
  - Clean-room `.host-bundle` (`tools/package-host-bundle.ps1`): `pnpm run doctor` 6/6 PASS, `solutions/09-device-parameters` verified on `ES3C28P` (`COM5`, `mic.gain=75`), `solutions/14-historical-analytics` verified on `WS28P` (`COM17`, `imuAx=0.867`, SQLite `count=1`)
