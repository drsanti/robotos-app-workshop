# Implementation instructions

Implement the complete 18-project ROBOTOS App Workshop in this repository. Read README, WORKSHOP and docs/{ARCHITECTURE,PROJECT-CATALOG,LAYOUT,SDK-REFERENCE,ROADMAP,ACCEPTANCE,STATUS}.md.

Start with a small real-device POC in poc/reference-device-dashboard. Use Node.js LTS, Next.js 16 App Router, React 19, TypeScript, Tailwind CSS 4, pnpm; separate long-running Node.js device gateway with existing ROBOTOS TypeScript SDK, native FFI and ws. Confirm exact compatible dependency versions and lock them. Use the identical prebuilt reference firmware from robotos-firmware-workshop on WS28P and ES3C28P. No firmware coding, compilation, or training for learners. Do not fork or duplicate firmware, SDK, middleware, Inspector, or models. Reuse current canonical packages/contract.

POC must read actual device data, expose REST and WebSocket, display capability-aware telemetry in Next, verify safe audio/LED command and real ACK/timeout, prove Inspector coexists, exercise HMR/reconnect and confirm AI event transport. Use approved redistributable host binaries, proto schemas and reference images; record hashes. Confirm device and protocol compatibility, not just build. If a blocker is found, continue independent implementation and state precisely what is missing; do not claim simulated output is hardware evidence.

Then implement all 18 catalog projects, including complete reference solutions and focused student coding tasks. Every project runs independently from its folder in VS Code. Use shared packages for plumbing; expose meaningful application code to learners. Include detailed source walkthrough, real tests, expected output, and troubleshooting. Keep scope appropriate for 3 hours: five coding labs + capstone, other projects self-study. Include robotos doctor and robotos ui throughout; do not rebuild Inspector. Hardware first; explicit replay mode only when labeled. See acceptance document for details.

Keep working continuously through implementation and tests; do not stop at planning or empty scaffolding. Avoid repetitive governance and unnecessary cross-repo changes. Only change upstream components when required by verified integration gaps and within authorized scope; coordinate common firmware artifact with firmware maintainer. No CI changes. Commit and push meaningful changes, never publish unverified participant bundles, never expose private assets/credentials, never erase settings/model data without authorization. Record actual outcomes in docs/STATUS.md.


## Cross-Platform Windows ↔ macOS Sync & Host Bundle Policy (2026-12-12)

This repository is developed and used on both **Windows** and **macOS** (no GitHub Actions CI required).

- **Git sync**: Always run `git pull --rebase origin main` before starting work on either OS, and commit + push before switching machines. Respect `.gitattributes` (`* text=auto eol=lf`, `*.sh` LF, `*.ps1` CRLF).
- **`.host-bundle/` is OS-specific and gitignored**: Never commit `.host-bundle/` binaries to Git. On either OS, run `pnpm run fetch-bundle` (`node tools/fetch-bundle.mjs`) to download the matching release zip from `drsanti/robotos-app-workshop` (`v0.4.1-rc1` or `ROBOTOS_BUNDLE_TAG`):
  - Windows: `host-bundle-windows-x64.zip`
  - macOS: `host-bundle-macos-universal.zip` (automatically sets `chmod +x` on `bin/*` and clears `com.apple.quarantine`)
- **Rebuilding & publishing `.host-bundle` after `robotos` / `robotos-mcp` updates**:
  - **Windows**: run `.\tools\package-host-bundle.ps1` → upload `host-bundle-windows-x64.zip` to the GitHub Release tag (`--clobber`).
  - **macOS**: run `./tools/package-host-bundle.sh` → upload `dist/host-bundle-macos-universal.zip` to the GitHub Release tag (`--clobber`).
- **Manual shell env**: Windows uses `. .\tools\setup-env.ps1`; macOS/Linux uses `source ./tools/setup-env.sh`. `tools/run-lab.mjs` (`pnpm dev`) auto-configures env, `.dll`/`.dylib`, and `serial-bridge` on both OSes.
- **Machine Handoff**: When switching between Windows and macOS, check `../robotos-studio/docs/MACHINE-HANDOFF.md` (or update it before pushing) and run `git pull --rebase origin main` + `pnpm run fetch-bundle` on arrival.
