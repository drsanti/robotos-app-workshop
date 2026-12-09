import { existsSync } from "node:fs";
import { isAbsolute, join } from "node:path";
import { pathToFileURL } from "node:url";
import protobuf from "protobufjs";
import type { StreamKind } from "./types";
import type { WaveCommand } from "./audio.mjs";

export type LedFxCommand = {
  effect: number;
  r: number;
  g: number;
  b: number;
  n: number;
  delayMs: number;
  onMs: number;
  offMs: number;
  endMs: number;
  intensity: number;
};

export type DrawOpCommand = {
  op: number;
  x?: number;
  y?: number;
  w?: number;
  h?: number;
  color?: number;
  text?: string;
};

export type DrawCommand = {
  mode: number;
  pageId: number;
  ops: DrawOpCommand[];
};

export type ParamCommand = {
  op: number; // 0=get, 1=set(runtime), 2=list, 3=set+persist
  name: string;
  value?: string;
};

interface NativeNode {
  createSubscriber(topic: string, type: protobuf.Type): { onMessage(cb: (data: unknown) => void): void };
  createPublisher(topic: string, type: protobuf.Type): { publish(message: unknown): void };
  close(): Promise<void>;
}

export async function openSdk(name: string) {
  const entry = process.env.ROBOTOS_SDK_ENTRY;
  const interfaces = process.env.ROBOTOS_INTERFACES;
  if (!entry || !interfaces || !isAbsolute(entry) || !isAbsolute(interfaces)) throw new Error("Run pnpm run doctor; configure approved SDK and interface paths.");
  if (!process.env.ROBOTOS_CONNECT || process.env.ROBOTOS_LISTEN) throw new Error("Set ROBOTOS_CONNECT; unset ROBOTOS_LISTEN; start one serial bridge separately.");
  const robot = process.env.ROBOTOS_ROBOT_ID ?? "01";
  if (!/^[A-Za-z0-9_-]{1,32}$/.test(robot)) throw new Error("Invalid robot ID");
  const serial = await protobuf.load(join(interfaces, "robotos/serial/v1/serial.proto"));
  const sensors = await protobuf.load(join(interfaces, "robotos/sensor/v1/imu.proto"));
  const aiProtoPath = join(interfaces, "robotos/ai/v1/ai.proto");
  const aiProto = existsSync(aiProtoPath) ? await protobuf.load(aiProtoPath) : null;
  const sdk = await import(pathToFileURL(entry).href) as { Node: new (name: string) => NativeNode };
  const node = new sdk.Node(name);
  const routes: Partial<Record<StreamKind, [string, protobuf.Type]>> = {
    board: ["sys/board", serial.lookupType("robotos.serial.v1.BoardInfo")],
    battery: ["sensor/battery", serial.lookupType("robotos.serial.v1.BatteryStatus")],
    imu: ["sensor/imu", sensors.lookupType("robotos.sensor.v1.Imu")],
    mic: ["audio/mic/level", serial.lookupType("robotos.serial.v1.AudioLevel")],
    ledState: ["actuator/led/state", serial.lookupType("robotos.serial.v1.LedState")],
    paramEvent: ["param/event", serial.lookupType("robotos.serial.v1.ParamEvent")],
    cmdAck: ["cmd/ack", serial.lookupType("robotos.serial.v1.CmdAck")],
    ...(aiProto ? { ai: ["ai/event", aiProto.lookupType("robotos.ai.v1.ClassificationEvent")] } : {})
  };
  let wavePublisher: ReturnType<NativeNode["createPublisher"]> | undefined;
  let ledPublisher: ReturnType<NativeNode["createPublisher"]> | undefined;
  let drawPublisher: ReturnType<NativeNode["createPublisher"]> | undefined;
  let paramPublisher: ReturnType<NativeNode["createPublisher"]> | undefined;
  return {
    robot,
    hasAiSchema: Boolean(aiProto),
    prepareWave() { wavePublisher ??= node.createPublisher(`/robot/${robot}/effect/wave/cmd`, serial.lookupType("robotos.serial.v1.WaveCmd")); },
    publishWave(command: WaveCommand) {
      if (!wavePublisher) throw new Error("Audio publisher not enabled");
      wavePublisher.publish(command);
    },
    prepareLed() { ledPublisher ??= node.createPublisher(`/robot/${robot}/actuator/led/fx`, serial.lookupType("robotos.serial.v1.LedFx")); },
    publishLedFx(command: LedFxCommand) {
      if (!ledPublisher) throw new Error("LED publisher not enabled");
      ledPublisher.publish(command);
    },
    prepareDraw() { drawPublisher ??= node.createPublisher(`/robot/${robot}/display/draw/cmd`, serial.lookupType("robotos.serial.v1.DrawCmd")); },
    publishDraw(command: DrawCommand) {
      if (!drawPublisher) throw new Error("Draw publisher not enabled");
      drawPublisher.publish(command);
    },
    prepareParam() { paramPublisher ??= node.createPublisher(`/robot/${robot}/param/cmd`, serial.lookupType("robotos.serial.v1.ParamCmd")); },
    publishParam(command: ParamCommand) {
      if (!paramPublisher) throw new Error("Param publisher not enabled");
      paramPublisher.publish(command);
    },
    subscribe(kind: StreamKind, callback: (data: unknown) => void) {
      const route = routes[kind];
      if (!route) return;
      const [topic, schema] = route;
      return node.createSubscriber(`/robot/${robot}/${topic}`, schema).onMessage(callback);
    },
    close: () => node.close()
  };
}
