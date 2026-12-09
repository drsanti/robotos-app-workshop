# 18 independent projects

Each folder is independently runnable from the workspace without starting a previous project. Both = WS28P and ES3C28P, capability-specific UI. The early backend-only projects need no artificial Next.js UI. Project 16 reuses the existing Inspector, with a small student probe, not a duplicate Inspector implementation.

| Directory | Boards | Learner code | Expected result |
|---|---|---|---|
| `01-device-connection` | Both | TypeScript Node/subscriber, protobuf, presence, board capabilities | Read real BoardInfo and battery; disconnect/reconnect |
| `02-device-rest-api` | Both | Next Route Handler, DTO validation, status codes | GET device/status returns fresh data or explicit unavailable |
| `03-websocket-server` | Both | Node gateway subscriber, bounded broadcast, client lifecycle | Two clients receive real timestamped samples |
| `04-device-dashboard` | Both | React components, fetch, state, capability-aware UI | Board, battery and connection state |
| `05-realtime-sensor-charts` | Both | WebSocket hook, bounded chart buffers, units | WS28P six axes; ES3C28P mic level |
| `06-device-visualizer` | Both | 2D/3D visualization or audio level/waveform | Tilt or supported audio visualization; no fabricated orientation |
| `07-remote-audio-control` | Both | Typed publisher, REST, slider, validation, command outcome | Bounded tone and stop; audible real result |
| `08-led-lcd-control` | Both | Color picker / supported remote canvas API and ACK | ES3C28P RGB; supported LCD canvas on either board |
| `09-device-parameters` | Both | Allowlisted parameter read/write, validation and timeout | Read and update safe non-persistent parameter |
| `10-motion-ai-dashboard` | WS28P | MCU recognition stream, generic class metadata, event freshness | Real motion results and identity; full scores only if available |
| `11-speech-ai-dashboard` | ES3C28P | MCU keyword stream, generic class metadata | Real spoken recognition results; no raw audio persistence |
| `12-ai-action-mapping` | Both | Backend event handler, stable IDs, rules, rearm/cooldown | Map actual event to browser action or safe device output |
| `13-sensor-data-logger` | Both | SQLite, Drizzle, sampling and timestamps | Bounded local recording, restart and clear |
| `14-historical-analytics` | Both | Time-range query, aggregate statistics, chart | Read historical data with actual units and gaps |
| `15-smart-device-management` | Both | Capstone integrates REST, live stream, commands, AI and database | Responsive complete device dashboard |
| `16-system-inspector` | Both | Existing robotos doctor/ui; graph and topic inspection; student pub/sub probe | Inspect same live system alongside app; read-only CLI/UI |
| `17-mcu-health-monitor` | Both | Compute rate, freshness and status from observed data | Battery, uptime if published, rate, online/offline |
| `18-system-observability` | Both | Alert transitions, deduplication, recovery and event log | Disconnect, stale data and command timeout alerts |

Levels: 01–03 backend; 04–06 frontend and live data; 07–09 device control; 10–12 Edge AI; 13–15 integration; 16–18 monitoring. Each has README, starter code (where useful), reference solution, expected real results, tests and troubleshooting. Starter and solution must run independently; initial starter must compile and clearly mark not-yet-implemented behavior, not fake telemetry. Solutions must work with real hardware. Projects 10–12 require the exact reference firmware, model and live middleware path verified; project 06 must distinguish gravity tilt, angular velocity and orientation. Do not present deterministic fixtures as trained recognition.
