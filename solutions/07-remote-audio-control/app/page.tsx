"use client";
import { useState } from "react";
import { useTelemetry } from "../hooks/use-telemetry";
import { DeviceCards } from "../components/device-cards";

export default function Page(){
  const {snapshot,connected,error}=useTelemetry(true);
  const [frequencyHz,setFrequency]=useState(440),[amplitude,setAmplitude]=useState(0.05),[durationMs,setDuration]=useState(200);
  const [pending,setPending]=useState(false),[result,setResult]=useState("No command submitted");
  const ready=connected&&snapshot?.status==="recent"&&["ws28p","es3c28p"].includes(snapshot.board?.model?.toLowerCase()??"");
  async function send(action:"play"|"stop"){
    if(!ready||pending)return;
    setPending(true);
    try{
      const response=await fetch("/api/audio",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(action==="play"?{action,frequencyHz,amplitude,durationMs}:{action}),signal:AbortSignal.timeout(4000)});
      const data=await response.json();
      setResult(response.ok?data.message:String(data.error??"Command rejected"));
    }catch{setResult("Outcome unknown. Do not retry automatically; inspect the board.");}
    finally{setPending(false);}
  }
  return <main className="mx-auto max-w-5xl px-5 py-10">
    <header className="mb-7 flex flex-wrap justify-between gap-4"><div><p className="text-sm text-slate-500">ROBOTOS · Workshop 07</p><h1 className="mt-2 text-3xl font-semibold">Remote audio control</h1><p className="mt-2 text-sm text-slate-600">Next.js → Node.js gateway → typed WaveCmd</p></div><p role="status">{ready?"Recent board telemetry":"Waiting for supported board"}</p></header>
    {error&&<p role="alert" className="mb-4 bg-amber-50 p-3">{error}</p>}
    <DeviceCards snapshot={snapshot}/>
    <section className="mt-6 space-y-5 rounded-xl border border-slate-200 bg-white p-6">
      <h2 className="text-lg font-semibold">Bounded sine tone</h2>
      <label className="block text-sm">Frequency: {frequencyHz} Hz<input className="mt-2 block w-full" type="range" min="200" max="1000" step="10" value={frequencyHz} onChange={e=>setFrequency(Number(e.target.value))}/></label>
      <label className="block text-sm">Amplitude: {amplitude.toFixed(2)} of full scale<input className="mt-2 block w-full" type="range" min="0.01" max="0.15" step="0.01" value={amplitude} onChange={e=>setAmplitude(Number(e.target.value))}/></label>
      <label className="block text-sm">Duration: {durationMs} ms<input className="mt-2 block w-full" type="range" min="100" max="500" step="50" value={durationMs} onChange={e=>setDuration(Number(e.target.value))}/></label>
      <div className="flex gap-3"><button disabled={!ready||pending} onClick={()=>void send("play")} className="rounded-md bg-slate-900 px-4 py-2 text-white disabled:opacity-40">Play tone</button><button disabled={!ready||pending} onClick={()=>void send("stop")} className="rounded-md border px-4 py-2 disabled:opacity-40">Stop</button></div>
      <p role="status" className="text-sm text-slate-600">{result}</p>
      <p className="text-xs text-slate-500">Finite bursts only. A 202 response does not mean the MCU executed the command. Confirm on the board and compare the actual middleware topic in Inspector.</p>
    </section>
  </main>;
}
