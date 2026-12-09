# Status

Initial specifications plus eight reference application sources. No verified participant release or approved native SDK/CLI/bridge bundle yet. Source baselines: robotos 06cbaf6, firmware workshop a4a1c79. Upstream workshop boot/AI evidence is not end-to-end evidence for this repository.

| Phase | Status |
|---|---|
| P0 — initial reference POC | Source only, hardware/browser not run |
| P1 — shared gateway, telemetry state, workspace and doctor | Initial implementation; pure telemetry and audio-validation tests PASS (4/4, Node 22.16.0); workspace install/build pending |
| P2 — examples 01, 02, 03, 04, 05, 07, 16 | Reference implementations committed; dependency install, compilation, physical tests pending |
| P4 — example 17 | Read-only health monitor reference; pending verification |
| Remaining projects (06, 08–15, 18) | Pending |
| Student starter/solution split | Pending; current examples contain focused tasks in README |
| Approved binaries, lockfile, full hardware POC, dry run | Pending |

The implemented examples require an approved local SDK dist entry, native library, canonical interfaces and one working serial bridge. No private dependencies are distributed here yet. The gateway currently observes BoardInfo, BatteryStatus, IMU and AudioLevel; it has a narrow opt-in WaveCmd API for lab 07 only, with bounded finite tone/stop and unconfirmed middleware submission; no authoritative presence integration or AI events. The existing POC remains unchanged. Charts use bounded decimated snapshots and health uses a freshness heuristic. No synthetic hardware values.

The exact committed telemetry-state module and test file were verified by Git blob hash and ran under Node 22.16.0: 2/2 tests PASS. The doctor ran and correctly reported missing SDK entry, canonical schemas and mesh configuration. The committed audio validation module and test were likewise verified by Git blob hash and executed under Node 22.16.0. Combined Node test result: 4/4 PASS. These are pure logic tests, not actual MCU commands. TypeScript/Next builds and browser/hardware integration are pending (no pnpm, dependency registry connectivity, native SDK or physical board access). Known blockers: verify native SDK/bridge/CLI version and public distribution, reference firmware actual model identity, canonical AI path and applicable mic stream, complete lockfile, tests, command ACK handling and full 180-minute dry run. No CI changes.
