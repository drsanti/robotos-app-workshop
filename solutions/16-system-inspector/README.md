# 16 — System Inspector & Coexistence

## 1. Project Overview

Run diagnostic mesh probes (`probe.ts`) alongside `robotos doctor`, `robotos node list`, `robotos topic list`, and `robotos ui --port 4789` on the same mesh.

- **Supported Boards:** Both (`ws28p`, `es3c28p`)
- **Required Firmware:** **`robotos-fw/0.4.1-rc1`** (Protocol `v3`, from `robotos-firmware` `fw/ws28p` or `fw/es3c28p` — older firmware builds are not compatible)
- **Hardware / Toolchain:** USB-C data cable, Node.js 24 LTS + `pnpm`. **No ESP-IDF installation is required.**

### Learning Objectives
- Verify that multiple ROBOTOS mesh consumers coexist cleanly without serial port contention.
- Use CLI diagnostics (`robotos doctor`, `topic list`) and the web Inspector (`:4789`) to debug missing messages.
- Inspect decoded topic traffic directly from the mesh.

## 2. Core Concepts & Theory

### Multi-Consumer Mesh Observability
In traditional serial-only workflows, opening a debugger means closing your application because only one process can own `COMx` or `/dev/ttyACM0`:
- **Brokered Mesh (`:7447`):** `serial-bridge` is the single owner of the USB serial port. Your application, `probe.ts`, and `robotos ui --port 4789` all attach as peer mesh nodes.
- **Zero-Disruption Debugging:** You can inspect live topics, verify protobuf schemas, and check node health without ever stopping your running app.

## 3. Architecture Diagram

### Block Diagram

```
┌──────────────────┐   USB Serial   ┌─────────────────┐   Mesh (:7447)   ┌──────────────────┐
│ ESP32-S3 Board   │ ◄────────────► │  serial-bridge  │ ◄──────────────► │ probe.ts (CLI)   │
└──────────────────┘                └────────┬────────┘                  └──────────────────┘
                                             │ :7447 (Coexistence)
                                             ▼
                                    ┌─────────────────┐
                                    │ robotos ui      │
                                    │ (Inspector:4789)│
                                    └─────────────────┘
```

### Sequence Diagram

```
probe.ts / CLI     ROBOTOS Mesh (:7447)     serial-bridge       robotos ui (:4789)
   |                       |                      |                     |
   |-- doctor / probe ---->|<- BoardInfo ---------|                     |
   |                       |                      |-- live topics ----->|
   | (coexists cleanly without port conflict)                           |
```

## 4. Prerequisites (Before Running Any Lab)

> **Important:** Always `cd` into this project directory first (`cd solutions/16-system-inspector`) before running the commands below, and confirm your board is flashed with **`robotos-fw/0.4.1-rc1`** (Protocol `v3`).

1. Confirm you are inside `solutions/16-system-inspector`, and install dependencies once from the repository root:
   ```bash
   pnpm --dir ../.. install
   ```
2. Load the ROBOTOS host environment variables from inside this project folder:
   - **Windows PowerShell:** `. ..\..\tools\setup-env.ps1` *(auto-configures `.host-bundle` paths and adds `serial-bridge` / `robotos` to `PATH`)*
   - **macOS / Linux:** `source ../../tools/setup-env.example.sh` *(after editing local paths)*
3. Verify the environment and start `serial-bridge` in a separate terminal (close any other serial monitor or Studio session using the COM/tty port):
   ```bash
   pnpm --dir ../.. run doctor
   ```
4. *(Optional)* Inspect live mesh traffic in parallel:
   ```bash
   robotos ui --port 4789
   ```

## 5. How to Run

> Running the **reference solution** in `solutions/16-system-inspector` (student starter is in `projects/16-system-inspector`).

### Windows (PowerShell)
```powershell
cd solutions/16-system-inspector
pnpm dev
```

### macOS / Linux (bash / zsh)
```bash
cd solutions/16-system-inspector
pnpm dev
```

- Press `Ctrl+C` in the terminal to stop the application cleanly before switching to another lab.

## 6. Source Walkthrough (Self-Study Lab)

This is a **complete runnable self-study lab** — inspect the files below to see how the pattern works end-to-end:

- `probe.ts`: Connects to the ROBOTOS mesh, prints discovered nodes/topics, and reports live message cadence.

## 7. Expected Behavior & Output

- Running `pnpm dev` prints active mesh status and live device frames while `robotos ui --port 4789` simultaneously displays the same topics in your browser.

## 8. Hands-On Experiments

- Run `robotos node list` and `robotos topic list` in a second terminal while `pnpm dev` is active.

## 9. Troubleshooting

- **`pnpm run doctor` fails on `ROBOTOS_SDK_ENTRY` / `ROBOTOS_INTERFACES`:** Make sure you sourced `setup-env` in the *same* terminal before running `pnpm dev`.
- **No telemetry appears:** Confirm `serial-bridge` is running on the correct COM/tty port, no other app owns the port, and run `robotos topic list` or `robotos ui --port 4789` to verify the board is publishing.
- **Port `3000` or `3001` already in use:** Stop the previous lab with `Ctrl+C` before starting a new one.
- **Capability shows `N/A`:** Check whether you are using `ws28p` (IMU, no mic/speaker) vs. `es3c28p` (mic/speaker, no IMU).
