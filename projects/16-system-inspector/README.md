# 16 — System Inspector & Coexistence

## 1. Project Overview

Run diagnostic mesh probes (`probe.ts`) alongside `robotos doctor`, `robotos node list`, `robotos topic list`, and `robotos ui --port 4789` on the same mesh.

- **Supported Boards:** Both (`ws28p`, `es3c28p`)
- **Required Firmware:** **`robotos-fw/0.4.1-rc1`** (Protocol `v3`, prebuilt reference firmware for `ws28p` or `es3c28p` from the public Firmware Workshop — older firmware builds are not compatible)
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

## 4. How to Run (One Command)

> **Before you start:**
> - Confirm your board is flashed with **`robotos-fw/0.4.1-rc1`** (Protocol `v3`).
> - Close any ESP-IDF Monitor or RobotOS Studio session using your board's serial port.
> - Always `cd` into `projects/16-system-inspector` first.

### Step 1 — Install Dependencies (Run Once from Repo Root)

```bash
pnpm install
```
- **Why:** Links workspace packages and installs Next.js, React, TypeScript, and `tsx`.

### Step 2 — Run This Lab with One Command

```powershell
cd projects\16-system-inspector   # (macOS/Linux: cd projects/16-system-inspector)
pnpm dev
```

- **What `pnpm dev` does automatically (`tools/run-lab.mjs`):**
  1. Loads `.host-bundle` environment variables (`ROBOTOS_SDK_ENTRY`, `ROBOTOS_INTERFACES`, `ROBOTOS_FFI_LIB`, and `PATH`).
  2. Auto-detects your connected ESP32-S3 board and starts `serial-bridge --port auto --cmd-topic all` on `tcp/127.0.0.1:7447` (or reuses an already-running bridge). *(Set `$env:ROBOTOS_PORT="COM17"` if you have multiple boards plugged in.)*
  3. Starts this lab: launches `tsx probe.ts` directly in this terminal.
- **What you should see:** `[bridge] serial-bridge: COMx @ 921600 baud` followed by live telemetry output in this terminal.
- **To stop:** Press `Ctrl+C` once — `run-lab.mjs` cleanly stops both the app and `serial-bridge`.

### (Optional) Inspect Live Mesh Traffic in a Second Terminal

```powershell
cd projects\16-system-inspector
. ..\..\tools\setup-env.ps1
robotos ui --port 4789
# Open http://127.0.0.1:4789/ in your browser
```

## 5. Source Code Walkthrough

All files in `projects/16-system-inspector` are complete and ready to run. Inspect the files below to see how the pattern works end-to-end:

- `probe.ts`: Connects to the ROBOTOS mesh, prints discovered nodes/topics, and reports live message cadence.

## 6. Expected Behavior & Output

- Running `pnpm dev` prints active mesh status and live device frames while `robotos ui --port 4789` simultaneously displays the same topics in your browser.

## 7. Hands-On Experiments

- Run `robotos node list` and `robotos topic list` in a second terminal while `pnpm dev` is active.

## 8. Troubleshooting

- **`setup-env.ps1` not found:** Make sure you `cd` into `projects/16-system-inspector` first, then run `. ..\..\tools\setup-env.ps1`.
- **`robotos` or `serial-bridge` not recognized:** Run `. ..\..\tools\setup-env.ps1` in that exact terminal window first.
- **`robotos ui --port 4789` fails (`os error 10048`):** Port `4789` is already running—open `http://127.0.0.1:4789` directly or use `robotos ui --port 4790`.
- **No telemetry appears:** Confirm `serial-bridge` is running in Terminal 1 on the right COM port and your board runs `robotos-fw/0.4.1-rc1`.
- **Port `3000` or `3001` already in use:** Stop the previous lab with `Ctrl+C` before starting a new one.
- **Capability shows `N/A`:** Check whether you are using `ws28p` (IMU, no mic/speaker) vs. `es3c28p` (mic/speaker, no IMU).
