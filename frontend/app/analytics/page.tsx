"use client";
import { useEffect, useState } from "react";
import { api, inr } from "@/lib/api";

type Row = { label: string; median: number; count: number };
function Bars({ title, rows }: { title: string; rows: Row[] }) {
  const max = Math.max(0, ...rows.map(r => r.median));
  return (
    <section className="card">
      <div className="mb-5 flex items-center justify-between gap-3">
        <h2 className="font-semibold text-slate-950">{title}</h2>
        <span className="text-xs text-slate-500">{rows.length} groups</span>
      </div>
      <div className="space-y-4">
        {rows.map(r => (
          <div key={r.label} title={`${r.count} listings`}>
            <div className="flex justify-between gap-4 text-sm">
              <span className="truncate font-medium text-slate-700">{r.label}</span>
              <span className="shrink-0 tabular-nums text-slate-600">{inr(r.median)}</span>
            </div>
            <div className="mt-2 h-2 overflow-hidden rounded-full bg-slate-100">
              <div className="h-full rounded-full bg-emerald-700" style={{ width: `${max ? r.median / max * 100 : 0}%` }} />
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

export default function Analytics() {
  const [d, setD] = useState<{ brands: Row[]; years: Row[] } | null>(null);
  const [err, setErr] = useState("");
  useEffect(() => { api<{ brands: Row[]; years: Row[] }>("/analytics").then(setD).catch(e => setErr(e.message)); }, []);
  if (!d) return <div className="card text-sm text-slate-500" role={err ? "alert" : "status"}>{err || "Loading market data…"}</div>;
  return (
    <>
      <div className="mb-8">
        <p className="eyebrow">The used-car market</p>
        <h1 className="page-title">Market analytics</h1>
        <p className="mt-3 text-sm leading-6 text-slate-600">Median listed prices for groups with at least 15 listings.</p>
      </div>
      <div className="grid items-start gap-5 lg:grid-cols-2">
        <Bars title="By brand" rows={d.brands} />
        <Bars title="By model year" rows={d.years} />
      </div>
    </>
  );
}
