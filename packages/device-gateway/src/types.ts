export type DeviceStatus = "waiting" | "recent" | "stale";
export type Board = { uuid: string | null; model: string | null; firmware: string | null; capabilities: number | null; uptimeSeconds: number | null };
export type Battery = { percent: number | null; millivolts: number | null; receivedAt: number };
export type Vector3 = [number | null, number | null, number | null];
export type Imu = { acceleration: Vector3 | null; angularVelocity: Vector3 | null; receivedAt: number };
export type Mic = { rms: number | null; peak: number | null; dbfs: number | null; clipped: boolean | null; receivedAt: number };
export type Snapshot = { source: "hardware"; board: Board | null; boardAt: number | null; battery: Battery | null; imu: Imu | null; mic: Mic | null; receivedAt: number | null; status: DeviceStatus; imuRateHz: number; micRateHz: number; serverTime: number };
export type StreamKind = "board" | "battery" | "imu" | "mic";
