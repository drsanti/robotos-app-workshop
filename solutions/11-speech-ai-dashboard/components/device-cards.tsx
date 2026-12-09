import type { Snapshot } from "@robotos-workshop/device-gateway/types";
export function DeviceCards({ snapshot }: { snapshot: Snapshot | null }) {
  const show = (v: string | number | null | undefined, suffix = "") => v == null ? "Unavailable" : `${v}${suffix}`;
  const cards = [
    ["Board", show(snapshot?.board?.model)],
    ["Firmware", show(snapshot?.board?.firmware)],
    ["Battery", show(snapshot?.battery?.percent, "%")],
    ["Reported uptime", show(snapshot?.board?.uptimeSeconds == null ? null : Math.floor(snapshot.board.uptimeSeconds), " s")]
  ];
  return <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4" aria-label="Last received device information">
    {cards.map(([label, value]) => <article key={label} className="rounded-xl border border-slate-200 bg-white p-5">
      <h2 className="text-sm text-slate-500">{label}</h2><p className="mt-2 break-words text-xl font-semibold">{value}</p>
    </article>)}
  </section>;
}
