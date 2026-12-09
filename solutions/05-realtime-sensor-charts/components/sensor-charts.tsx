"use client";
import { useEffect, useState } from "react";
import type { Snapshot } from "@robotos-workshop/device-gateway/types";
type Sample = { time: number; values: (number | null)[] };
function Plot({ title, samples, labels, unit }: { title: string; samples: Sample[]; labels: string[]; unit: string }) {
  const valid = samples.flatMap(s => s.values.filter((x): x is number => x != null && Number.isFinite(x)));
  const min = valid.length ? Math.min(...valid) : 0;
  const max = valid.length ? Math.max(...valid) : 1;
  const span = max === min ? 1 : max - min;
  const start = samples[0]?.time ?? 0, duration = Math.max(1, (samples.at(-1)?.time ?? start) - start);
  const colors = ["#2563eb", "#059669", "#be123c"];
  return <article className="rounded-xl border border-slate-200 bg-white p-5">
    <h2 className="font-semibold">{title}</h2>
    <div className="mt-2 flex flex-wrap gap-4 text-sm">{labels.map((label,i) => <span key={label} style={{color:colors[i]}}>{label}: {samples.at(-1)?.values[i]?.toFixed(2) ?? "—"} {unit}</span>)}</div>
    {valid.length ? <svg viewBox="0 0 600 150" className="mt-4 w-full" role="img" aria-label={title}>
      {[15,55,95,135].map(y => <line key={y} x1="0" x2="600" y1={y} y2={y} stroke="#e2e8f0"/>)}
      {labels.map((label,i) => {
        let d = "", pen = false, last = 0;
        for (const s of samples) {
          const v = s.values[i];
          if (v == null || !Number.isFinite(v)) { pen = false; continue; }
          const x = (s.time-start)/duration*600, y=135-(v-min)/span*120;
          d += `${pen && s.time-last<1000?"L":"M"} ${x} ${y} `; pen = true; last=s.time;
        }
        return <path key={label} d={d} fill="none" stroke={colors[i]} strokeWidth="2" />;
      })}
    </svg> : <p className="mt-6 text-sm text-slate-500">Waiting for applicable live sensor messages.</p>}
    <p className="text-xs text-slate-500">Auto scale · {valid.length ? `${min.toFixed(2)} to ${max.toFixed(2)} ${unit}`:"no samples"} · up to 100 received snapshots</p>
  </article>;
}
function append(old: Sample[], time: number, values: (number | null)[]) {
  if (old.at(-1)?.time === time) return old;
  return [...old, {time, values}].slice(-100);
}
export function SensorCharts({ snapshot, connected }: { snapshot: Snapshot | null; connected: boolean }) {
  const [acc,setAcc]=useState<Sample[]>([]),[gyro,setGyro]=useState<Sample[]>([]),[mic,setMic]=useState<Sample[]>([]);
  const uuid=snapshot?.board?.uuid;
  useEffect(()=>{setAcc([]);setGyro([]);setMic([]);},[uuid]);
  useEffect(()=>{
    if(!connected||snapshot?.status!=="recent")return;
    const {imu,mic:audio,serverTime}=snapshot;
    if(imu&&serverTime-imu.receivedAt<=10000){
      if(imu.acceleration)setAcc(old=>append(old,imu.receivedAt,imu.acceleration!));
      if(imu.angularVelocity)setGyro(old=>append(old,imu.receivedAt,imu.angularVelocity!));
    }
    if(audio&&serverTime-audio.receivedAt<=10000)setMic(old=>append(old,audio.receivedAt,[audio.rms,audio.peak]));
  },[snapshot,connected]);
  const caps=snapshot?.board?.capabilities;
  return <section className="mt-6 grid gap-4">
    <p className="text-sm text-slate-600">{!connected||snapshot?.status!=="recent"?"Stream waiting/stale; plots retain history.":"Received sensor message rate (5 s estimate): "+((caps??0)&4?snapshot.imuRateHz.toFixed(1):snapshot.micRateHz.toFixed(1))+" Hz"}</p>
    {caps!=null&&(caps&4)!==0&&<><Plot title="Accelerometer" samples={acc} labels={["X","Y","Z"]} unit="m/s²"/><Plot title="Gyroscope" samples={gyro} labels={["X","Y","Z"]} unit="rad/s"/></>}
    {caps!=null&&(caps&2)!==0&&<Plot title="Microphone level" samples={mic} labels={["RMS","Peak"]} unit="counts"/>}
    {caps==null&&<p>Waiting for board capabilities.</p>}
  </section>;
}
