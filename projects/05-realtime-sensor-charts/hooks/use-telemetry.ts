"use client";
import { useEffect, useState } from "react";
import type { Snapshot } from "@robotos-workshop/device-gateway/types";
export function useTelemetry(stream = true) {
  const [snapshot, setSnapshot] = useState<Snapshot | null>(null);
  const [connected, setConnected] = useState(false);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    let stopped = false;
    let socket: WebSocket | undefined;
    let retry: ReturnType<typeof setTimeout> | undefined;
    let polling: ReturnType<typeof setInterval> | undefined;
    let liveSnapshot = false;
    let pending = false;
    const abort = new AbortController();
    async function read() {
      if (pending || stopped) return;
      pending = true;
      try {
        const res = await fetch("/api/device", { cache: "no-store", signal: abort.signal });
        if (!res.ok) throw new Error("REST unavailable");
        const data = await res.json() as Snapshot;
        if (!stopped && (!stream || !liveSnapshot)) { setSnapshot(data); setConnected(!stream); setError(null); }
      } catch { if (!stopped && (!stream || !liveSnapshot)) { setConnected(false); setError("REST gateway unavailable"); } }
      finally { pending = false; }
    }
    function connect() {
      if (stopped) return;
      socket = new WebSocket("ws://127.0.0.1:3001/ws");
      socket.onopen = () => { if (!stopped) setConnected(true); };
      socket.onmessage = event => {
        if (stopped) return;
        try {
          const data = JSON.parse(event.data) as Snapshot;
          if (data.source !== "hardware") throw new Error("Unexpected source");
          liveSnapshot = true; setSnapshot(data); setError(null);
        } catch { setError("Invalid message"); }
      };
      socket.onerror = () => socket?.close();
      socket.onclose = () => {
        if (stopped) return;
        setConnected(false); setError("Live connection lost; reconnecting");
        retry = setTimeout(connect, 1500);
      };
    }
    void read();
    if (stream) connect();
    else polling = setInterval(read, 1000);
    return () => { stopped = true; abort.abort(); clearInterval(polling); clearTimeout(retry); socket?.close(); };
  }, [stream]);
  return { snapshot, connected, error };
}
