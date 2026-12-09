import { isAbsolute, join } from "node:path";
import { pathToFileURL } from "node:url";
import protobuf from "protobufjs";
import type { StreamKind } from "./types";
import type { WaveCommand } from "./audio.mjs";
interface NativeNode {
  createSubscriber(topic: string, type: protobuf.Type): { onMessage(cb: (data: unknown) => void): void };
  createPublisher(topic: string, type: protobuf.Type): { publish(message: unknown): void };
  close(): Promise<void>;
}
export async function openSdk(name: string) {
  const entry = process.env.ROBOTOS_SDK_ENTRY;
  const interfaces = process.env.ROBOTOS_INTERFACES;
  if (!entry || !interfaces || !isAbsolute(entry) || !isAbsolute(interfaces)) throw new Error("Run pnpm doctor; configure approved SDK and interface paths.");
  if (!process.env.ROBOTOS_CONNECT || process.env.ROBOTOS_LISTEN) throw new Error("Set ROBOTOS_CONNECT; unset ROBOTOS_LISTEN; start one serial bridge separately.");
  const robot = process.env.ROBOTOS_ROBOT_ID ?? "01";
  if (!/^[A-Za-z0-9_-]{1,32}$/.test(robot)) throw new Error("Invalid robot ID");
  const serial = await protobuf.load(join(interfaces, "robotos/serial/v1/serial.proto"));
  const sensors = await protobuf.load(join(interfaces, "robotos/sensor/v1/imu.proto"));
  const sdk = await import(pathToFileURL(entry).href) as { Node: new (name: string) => NativeNode };
  const node = new sdk.Node(name);
  const routes: Record<StreamKind, [string, protobuf.Type]> = {
    board: ["sys/board", serial.lookupType("robotos.serial.v1.BoardInfo")],
    battery: ["sensor/battery", serial.lookupType("robotos.serial.v1.BatteryStatus")],
    imu: ["sensor/imu", sensors.lookupType("robotos.sensor.v1.Imu")],
    mic: ["audio/mic/level", serial.lookupType("robotos.serial.v1.AudioLevel")]
  };
  let wavePublisher: ReturnType<NativeNode["createPublisher"]> | undefined;
  return {
    robot,
    prepareWave() { wavePublisher ??= node.createPublisher(`/robot/${robot}/effect/wave/cmd`, serial.lookupType("robotos.serial.v1.WaveCmd")); },
    publishWave(command: WaveCommand) {
      if (!wavePublisher) throw new Error("Audio publisher not enabled");
      wavePublisher.publish(command); // SDK returns void; only local middleware acceptance is known.
    },
    subscribe(kind: StreamKind, callback: (data: unknown) => void) {
      const [topic, schema] = routes[kind];
      return node.createSubscriber(`/robot/${robot}/${topic}`, schema).onMessage(callback);
    },
    close: () => node.close()
  };
}
