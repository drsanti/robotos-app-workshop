import type { Snapshot } from "@robotos-workshop/device-gateway/types";
export function Health({ snapshot, connected }: { snapshot: Snapshot | null; connected: boolean }) {
  const now=snapshot?.serverTime??0, caps=snapshot?.board?.capabilities??0;
  function state(receivedAt: number | null | undefined) {
    if (!connected) return "Gateway unavailable";
    if(receivedAt==null)return "Unavailable";
    return now-receivedAt>10000?"Stale":`Recent · ${Math.max(0,(now-receivedAt)/1000).toFixed(1)} s ago`;
  }
  const rows=[["Board information",state(snapshot?.boardAt)],["Battery",state(snapshot?.battery?.receivedAt)],
    ...(caps&4?[["IMU",state(snapshot?.imu?.receivedAt)],["IMU arrival rate",connected&&snapshot?.imu? `${snapshot.imuRateHz.toFixed(1)} msg/s`:"Unavailable"]]:[]),
    ...(caps&2?[["Microphone",state(snapshot?.mic?.receivedAt)],["Microphone arrival rate",connected&&snapshot?.mic? `${snapshot.micRateHz.toFixed(1)} msg/s`:"Unavailable"]]:[])];
  return <section className="mt-6 rounded-xl border border-slate-200 bg-white p-5">
    <h2 className="text-lg font-semibold">Observed health</h2>
    <dl className="mt-4 divide-y divide-slate-100">{rows.map(([key,value])=><div key={key} className="flex flex-wrap justify-between gap-2 py-3"><dt className="text-sm text-slate-600">{key}</dt><dd className="text-sm font-medium">{value}</dd></div>)}</dl>
    <p className="mt-3 text-xs text-slate-500">10-second freshness heuristic; rates count real arrivals over 5 seconds. MCU heap, CPU load and other internal metrics are not available unless explicitly published.</p>
  </section>;
}
