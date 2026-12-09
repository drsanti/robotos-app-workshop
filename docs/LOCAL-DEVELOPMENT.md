# First implementation batch — maintainer quick start

Available reference labs: 01, 02, 03, 04, 05, 07, 16, 17. Source only; native distribution and frozen lockfile are still pending.

1. Obtain the approved local ROBOTOS TypeScript SDK build, matching native FFI, canonical interfaces and serial bridge/CLI. Use Node 24 LTS recommended, pnpm available. Do not install an unrelated registry package named robotos.
2. Set environment variables using tools/setup-env.example.sh or tools/setup-env.example.ps1 as a template (edit local copy/paths). Start the actual bridge separately in a terminal; follow SDK-REFERENCE.md. Avoid a competing serial monitor. Start with Workshop 1 reference firmware on either board, not a standalone sample image.
3. At workspace root run pnpm install, pnpm doctor and pnpm test. Dependency ranges are provisional until a tested lockfile is generated. Doctor only checks local paths/config; it is not a hardware probe.
4. Open one project folder and run pnpm dev. CLI labs 01/16 print actual decoded device messages. Lab 03 has pnpm client in another terminal. Next labs 02/04/05/07/17 open http://127.0.0.1:3000. Use the exact host, not localhost, for this first batch. Stop the application/gateway before switching projects.
5. Run robotos ui --port 4789 separately on the same mesh, compare observed data.

Lab 07 adds an opt-in, bounded WaveCmd command path with explicitly unconfirmed submission; verify physical output before classroom use. No AI event or actual raw-rate waveform support in this batch. An absent capability or missing/stale message is explicit; no fabricated data. The next agent must verify both physical boards, complete P0/P1, pin dependencies and bundle compatible approved SDK artifacts before treating these as classroom-ready. Then continue the remaining projects and separate starter/solution packages.
