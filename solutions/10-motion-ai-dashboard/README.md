# 10 · Motion AI Dashboard (`WS28P`)

Displays canonical `robotos.ai.v1.ClassificationEvent` (`modality=imu`) from `WS28P` over `serial-bridge` -> TS SDK -> Gateway WebSocket. Never fabricates class labels or scores when events are absent.

## Run
```sh
pnpm dev
```
Open `http://127.0.0.1:3000`.
