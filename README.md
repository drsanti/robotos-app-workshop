# ROBOTOS App Workshop

**Build real-time applications that connect to the physical world.**

Workshop 2 of the ROBOTOS Developer Workshop Series: a standalone, three-hour hands-on full-stack course using Node.js, TypeScript, Next.js App Router, React 19 and Tailwind CSS 4.

Use WS28P and ES3C28P with the exact approved prebuilt reference firmware **`robotos-fw/0.4.1-rc1` (Protocol v3)** from the [Firmware Workshop](https://github.com/drsanti/robotos-firmware-workshop) / `robotos-firmware` (`fw/ws28p`, `fw/es3c28p`). Older firmware versions are not compatible with `0x2E` AI events, `ParamCmd`/`ParamEvent`, or `WaveCmd`. No ESP-IDF installation, firmware coding, firmware compilation or model training is required for participants. Students write backend and frontend application code using the existing ROBOTOS SDK.

**Status: initial implementation; not yet a verified participant release.** Eight example sources and shared gateway are available. See [local development](docs/LOCAL-DEVELOPMENT.md) and [status](docs/STATUS.md).

- [Getting started](GETTING-STARTED.md)
- [180-minute workshop](WORKSHOP.md)
- [18-project catalog](docs/PROJECT-CATALOG.md)
- [Architecture and stack](docs/ARCHITECTURE.md)
- [Repository layout](docs/LAYOUT.md)
- [SDK and protocol integration](docs/SDK-REFERENCE.md)
- [Implementation roadmap](docs/ROADMAP.md)
- [Acceptance criteria](docs/ACCEPTANCE.md)
- [Status](docs/STATUS.md)
- [Agent implementation instructions](AGENTS.md)

The public participant bundle must be self-contained with approved redistributable tools and pinned dependencies; no private repository access. Prioritize a real-device proof of concept before expanding to all 18 projects.

## Architecture Diagram

### Block Diagram

```
┌──────────────────┐   USB Serial   ┌─────────────────┐   Mesh (:7447)   ┌─────────────────────┐
│ ESP32-S3 Board   │ ◄────────────► │  serial-bridge  │ ◄──────────────► │   device-gateway    │
│ (WS28P / ES3C28P)│   Protobuf/COBS│  (Host Binary)  │   Pub / Sub      │ (Node + TypeScript) │
└──────────────────┘                └────────┬────────┘                  └──────────┬──────────┘
                                             │                                      │
                                             │ :7447                                │ HTTP/WS (:3001)
                                             ▼                                      ▼
                                    ┌─────────────────┐                  ┌─────────────────────┐
                                    │   robotos ui    │                  │ Next.js 16 + React  │
                                    │ (Inspector:4789)│                  │ App Router (:3000)  │
                                    └─────────────────┘                  └─────────────────────┘
```

### Sequence Diagram

```
ESP32-S3        serial-bridge        ROBOTOS Mesh        device-gateway       Next.js UI
   |                  |                   |                    |                   |
   |-- BoardInfo ---->|                   |                    |                   |
   |-- Imu / Audio -->|                   |                    |                   |
   |                  |-- Pub protobuf -->|                    |                   |
   |                  |                   |-- SDK callback --->|                   |
   |                  |                   |                    |-- WS / REST ----->|
   |                  |                   |                    |                   |-- render
   |                  |                   |                    |<- POST command ---|
   |                  |                   |<- Pub Wave/LedCmd -|                   |
   |<- Cmd frame -----|<- Sub command ----|                    |                   |
   |-- CmdAck ------->|------------------>|------------------->|------------------>|
```
