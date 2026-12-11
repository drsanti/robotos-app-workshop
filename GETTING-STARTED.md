# Getting started — planned participant workflow

This repository is not classroom-ready until the POC and participant distribution are verified. Students need a board, data-capable USB cable, VS Code, supported Node.js LTS and pnpm. No ESP-IDF, C compiler, Rust compiler, private GitHub access or model training should be required on student machines.

1. Install the pinned Node LTS and pnpm version (exact versions will be recorded in the verified release). Run the supplied doctor command.
2. Obtain the verified public bundle with host SDK, native FFI, CLI, `serial-bridge`, `robotos-mcp`, and reference firmware manifest by running `pnpm run fetch-bundle` from the workspace root (downloads the platform `.host-bundle` from GitHub Releases into `.host-bundle/`). Install dependencies once from the workspace root with `pnpm install --frozen-lockfile`.
3. If necessary flash the matching prebuilt reference image from Workshop 1 using its approved tool. Verify version and digest; never erase NVS or model partitions by default. Do not flash a standalone example for this workshop.
4. Select the serial port in the provided tool and start one serial-bridge. Close Studio/serial monitors that own the port. Local mesh only; use an isolated domain/network per participant.
5. Run `robotos doctor`, `robotos node list`, `robotos topic list`, and `robotos ui --port 4789` against the same mesh. Verify real BoardInfo before coding.
6. Open the chosen project folder in VS Code. Run its documented `pnpm dev` (or CLI script for a backend-only lab). Write only the indicated TypeScript/TSX application functions. Use the complete reference solution if blocked.
7. Stop the app before switching labs; the serial bridge and Inspector can stay running. Stop tones/LED effects cleanly, close subscriptions and disconnect safely.

Use local HTTP/WebSocket ports 3000/3001 by default, Inspector 4789 and mesh 7447; detect port conflicts and allow overrides. No cloud services or live network dependency after setup. Hardware is the default; explicit replay/simulation mode must visibly label data and never masquerade as a live board.

See [SDK reference](docs/SDK-REFERENCE.md) for verified source contracts and [acceptance](docs/ACCEPTANCE.md) for release requirements.
