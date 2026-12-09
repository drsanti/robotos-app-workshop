# 06 · Device Visualizer

Capability-aware real-time device visualizer for both `WS28P` and `ES3C28P`.

- **WS28P (`caps & 4`)**: 2D SVG Spirit Level showing accelerometer-derived gravity tilt (`Roll`/`Pitch`) and angular velocity bars (`rad/s`). Explicitly distinguishes gravity tilt from world-frame orientation.
- **ES3C28P (`caps & 2`)**: Live microphone `dBFS` VU meter with RMS/Peak counts and clip indicator.

## Run
```sh
pnpm dev
```
Open `http://127.0.0.1:3000`.
