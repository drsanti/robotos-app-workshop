# Acceptance criteria

No criterion passes solely because a source file exists or simulated data renders. Mark PASS, FAIL, NOT RUN or BLOCKED with exact commit, board, firmware hash, host OS/toolchain, commands/logs and limits.

| ID | Required evidence |
|---|---|
| P0-01 | Same reference firmware hashes as Workshop 1, confirmed on both boards; no firmware development by students |
| P0-02 | Public-only SDK/FFI/bridge/CLI install, frozen dependencies, native library discovery on supported host matrix |
| P0-03 | Real BoardInfo, battery and applicable sensor messages → serial bridge → TS SDK → gateway → Next REST and browser WebSocket, both boards |
| P0-04 | Safe bounded tone on both boards and RGB on ES3C28P; capability gate; real ACK if supported, timeout/unconfirmed otherwise |
| P0-05 | Inspector shows same live mesh while browser app runs; one serial owner; HMR leaves gateway intact; unplug/replug, stale/online handling, clean shutdown |
| A01 | 18 independent projects and complete solutions with reproducible install, build, typecheck, tests, README; starter tasks focused on TS/TSX |
| A02 | Physical walkthrough of each applicable project; no fake sensor data; optional replay prominently labeled |
| A03 | Real MCU motion/speech recognition over reference firmware and canonical bridge path, dynamic IDs/roles and actual published scores; both board tracks |
| A04 | Command input validation, bounded output, ACK/timeout/disconnect, no unsafe retries, unsupported capability disabled |
| A05 | SQLite persists, queries and clears real sampled data; bounds, timestamps, no default recording of raw speech |
| A06 | Monitoring reports real observed uptime/rate/freshness/battery where available; alerts de-duplicate and resolve; unknown metrics explicit |
| A07 | Browser/REST/WS checks, local-only bindings and origin/host validation, stable gateway under HMR, bounded stream/queue memory, clean async SDK close |
| A08 | Public clean-room setup on supported Windows/macOS and Linux if advertised, no private repo/ESP-IDF/host compiler, offline after setup, approved licenses/artifact hashes |
| A09 | Instructor dry run 180 minutes with break, real coding tasks and recovery; accurate docs and accessible UI |

No changes to CI workflows. Use exact verified versions; do not claim an RC is a final release.
