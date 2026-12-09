# Status

Initial specifications plus first implementation batch. No verified participant release or approved native SDK/CLI/bridge bundle yet. Source baselines: robotos 06cbaf6, firmware workshop a4a1c79. Upstream workshop boot/AI evidence is not end-to-end evidence for this repository.

| Phase | Status |
|---|---|
| P0 — initial reference POC | Source only, hardware/browser not run |
| P1 — shared gateway, telemetry state, workspace and doctor | Initial implementation; pure state assertions executed in JS isolate, workspace test/build pending |
| P2 — examples 01, 02, 03, 04, 05, 16 | Read-only reference implementations committed; dependency install, compilation, physical tests pending |
| P4 — example 17 | Read-only health monitor reference; pending verification |
| Remaining projects (06–15, 18) | Pending except above |
| Student starter/solution split | Pending; current examples contain focused tasks in README |
| Approved binaries, lockfile, full hardware POC, dry run | Pending |

The implemented examples require an approved local SDK dist entry, native library, canonical interfaces and one working serial bridge. No private dependencies are distributed here yet. The gateway currently observes BoardInfo, BatteryStatus, IMU and AudioLevel; it has no command API, no authoritative presence integration, and no AI events. The existing POC remains unchanged. Charts use bounded decimated snapshots and health uses a freshness heuristic. No synthetic hardware values.

Pure state checks ran in the authoring JS environment; the committed Node test suite, TypeScript/Next builds and browser/hardware integration have not been executed (no dependency installation/native board access). Known blockers: verify native SDK/bridge/CLI version and public distribution, reference firmware actual model identity, canonical AI path and applicable mic stream, complete lockfile, tests, command ACK handling and full 180-minute dry run. No CI changes.
