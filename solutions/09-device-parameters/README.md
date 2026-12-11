# 09 — Device Parameters

## 1. Project Overview

Read and update runtime firmware parameters (such as `mic.gain`) from Next.js (`POST /api/param`) using `ParamCmd` and `ParamEvent`.

- **Supported Boards:** Both (`ws28p`, `es3c28p`; `mic.gain` on `es3c28p`)
- **Required Firmware:** **`robotos-fw/0.4.1-rc1`** (Protocol `v3`, from `robotos-firmware` `fw/ws28p` or `fw/es3c28p` — older firmware builds are not compatible)
- **Hardware / Toolchain:** USB-C data cable, Node.js 24 LTS + `pnpm`. **No ESP-IDF installation is required.**

### Learning Objectives
- Understand runtime parameter reflection without reflashing firmware.
- Handle asynchronous `ParamCmd` → `ParamEvent` confirmation loops.
- Keep parameter cache synchronized across multiple UI clients.

## 2. Core Concepts & Theory

### Runtime Parameter Store (ParamCmd / ParamEvent)
Hardcoding gains, thresholds, or intervals in firmware requires recompiling for every tuning change:
- **Command/Event Pattern:** The host sends `ParamCmd` (key + typed value). The firmware validates, applies the setting (e.g., `mic.gain = 75`), and broadcasts `ParamEvent` back to the mesh.
- **Single Source of Truth:** Updating the gateway parameter cache from `ParamEvent` guarantees that even if another tool (`robotos ui`) changes a parameter, your web UI stays in sync.

## 3. Architecture Diagram

### Block Diagram

```
┌──────────────────┐   Mesh (:7447)   ┌─────────────────┐   POST /api/param┌──────────────────┐
│ ESP32-S3 Board   │ ◄──────────────► │   gateway.ts    │ ◄─────────────── │ param-editor.tsx │
│ (mic.gain, etc.) │  ParamCmd/Event  │ (Param Cache)   │   key + value    │ (Live Config UI) │
└──────────────────┘                  └─────────────────┘                  └──────────────────┘
```

### Sequence Diagram

```
param-editor      POST /api/param      gateway.ts        ESP32-S3
   |                     |                 |                |
   |-- mic.gain = 75 --->|                 |                |
   |                     |-- setParam ---->|                |
   |                     |                 |-- ParamCmd --->| (apply)
   |                     |                 |<- ParamEvent --|
   |<- updated params ---|<- update cache -|                |
```

## 4. Prerequisites (Before Running Any Lab)

> **Important:** Always `cd` into this project directory first (`cd solutions/09-device-parameters`) before running the commands below, and confirm your board is flashed with **`robotos-fw/0.4.1-rc1`** (Protocol `v3`).

1. Confirm you are inside `solutions/09-device-parameters`, and install dependencies once from the repository root:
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

> Running the **reference solution** in `solutions/09-device-parameters` (student starter is in `projects/09-device-parameters`).

### Windows (PowerShell)
```powershell
cd solutions/09-device-parameters
pnpm dev
# Open http://127.0.0.1:3000 in your browser
```

### macOS / Linux (bash / zsh)
```bash
cd solutions/09-device-parameters
pnpm dev
# Open http://127.0.0.1:3000 in your browser
```

- Press `Ctrl+C` in the terminal to stop the application cleanly before switching to another lab.

## 6. Source Walkthrough (Self-Study Lab)

This is a **complete runnable self-study lab** — inspect the files below to see how the pattern works end-to-end:

- `app/api/param/route.ts` & `app/api/device/route.ts`: Parameter read/write endpoints.
- `components/param-editor.tsx`: Interactive parameter editor displaying current confirmed values.

## 7. Expected Behavior & Output

- Updating `mic.gain` (e.g., to `75` on `ES3C28P`) sends `ParamCmd`, receives `ParamEvent`, and updates the confirmed value in the UI.

## 8. Hands-On Experiments

- Change `mic.gain` from `30` to `85` on `ES3C28P` while watching `AudioLevel` sensitivity change in real time.

## 9. Troubleshooting

- **`pnpm run doctor` fails on `ROBOTOS_SDK_ENTRY` / `ROBOTOS_INTERFACES`:** Make sure you sourced `setup-env` in the *same* terminal before running `pnpm dev`.
- **No telemetry appears:** Confirm `serial-bridge` is running on the correct COM/tty port, no other app owns the port, and run `robotos topic list` or `robotos ui --port 4789` to verify the board is publishing.
- **Port `3000` or `3001` already in use:** Stop the previous lab with `Ctrl+C` before starting a new one.
- **Capability shows `N/A`:** Check whether you are using `ws28p` (IMU, no mic/speaker) vs. `es3c28p` (mic/speaker, no IMU).
