import { existsSync, statSync } from "node:fs";
import { isAbsolute, join } from "node:path";
let failed = false;
function check(name, ok, detail) {
  console.log(`${ok ? "PASS" : "FAIL"} ${name}: ${detail}`);
  if (!ok) failed = true;
}
const [major, minor] = process.versions.node.split(".").map(Number);
check("Node.js", major > 22 || (major === 22 && minor >= 13), process.versions.node);
const entry = process.env.ROBOTOS_SDK_ENTRY;
const interfaces = process.env.ROBOTOS_INTERFACES;
const file = p => Boolean(p && isAbsolute(p) && existsSync(p) && statSync(p).isFile());
check("SDK entry", file(entry), entry ?? "set ROBOTOS_SDK_ENTRY to approved dist/index.js");
check("Serial protobuf", file(interfaces && join(interfaces, "robotos/serial/v1/serial.proto")), interfaces ?? "set ROBOTOS_INTERFACES to canonical interfaces directory");
check("IMU protobuf", file(interfaces && join(interfaces, "robotos/sensor/v1/imu.proto")), interfaces ?? "missing");
check("Mesh client", Boolean(process.env.ROBOTOS_CONNECT && !process.env.ROBOTOS_LISTEN), "set ROBOTOS_CONNECT and unset ROBOTOS_LISTEN in app terminal");
if (process.env.ROBOTOS_FFI_LIB) check("Explicit native FFI", file(process.env.ROBOTOS_FFI_LIB), process.env.ROBOTOS_FFI_LIB);
else console.log("INFO Native FFI path not explicit; SDK bundled library discovery must succeed.");
console.log("Preflight only: this does not load native FFI, open serial, or prove hardware communication.");
if (failed) process.exitCode = 1;
