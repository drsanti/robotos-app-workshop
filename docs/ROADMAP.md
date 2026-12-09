# Implementation roadmap

1. **P0 hardware POC:** obtain pinned verified reference images and matching host SDK/FFI, CLI, bridge and schemas; confirm Windows x64 and macOS arm64 priority, Linux x64 if supported. Start single serial bridge, run inspector, subscribe to BoardInfo/battery and real sensor data, expose Next REST and gateway WebSocket. Verify live browser on both boards, safe audio command/ACK, LED capability, unplug/replug and HMR. Check native model events from both boards, not standalone example firmware. Record actual device/host version and logs.
2. P1 shared foundation: implement one reusable gateway lifecycle, types and UI, portable bootstrap/doctor, lockfile and packaging. Keep core lesson code visible.
3. P2 core labs 01–05, 07–09, 16; starters and solutions, real hardware tests. Prioritize classroom path over optional visual polish.
4. P3 AI labs 10–12; verify canonical events/metadata first. If blocked, continue non-AI work; fix only needed existing protocol integration, no duplicate runtime.
5. P4 advanced labs 06, 13–15, 17–18; SQLite, charts, capstone, health and alert transitions.
6. P5 full acceptance: all 18 projects/solutions typecheck, build, test and run independently; physical walkthrough both applicable boards; verify public clean-room packaging, no private dependencies, 180-minute dry run, accessibility and offline operation.

Keep work practical, commit meaningful increments, update STATUS with evidence. No GitHub CI changes, no unnecessary governance, no unverified releases. No user approval required for routine coding; stop only at actual dependency/authorization boundary.
