"use client";
import { useEffect, useState } from "react";
import { api, inr } from "@/lib/api";

type S = { mae: number; rmse: number; r2: number; mdape: number };
type Info = { rows: number; served_model: string; cv: Record<string, S>; test: S; baseline_test: S;
  interval: { test_coverage: number }; importance: Record<string, number> };

function Table({ title, rows }: { title: string; rows: [string, S][] }) {
  return (
    <div className="card overflow-x-auto">
      <h2 className="mb-4 font-semibold text-slate-950">{title}</h2>
      <table className="w-full min-w-[620px] text-sm">
        <thead>
          <tr className="text-left text-xs font-medium uppercase tracking-wide text-slate-500">
            <th className="py-3 pr-4">Model</th><th className="pr-4">MAE</th><th className="pr-4">RMSE</th><th className="pr-4">R²</th><th>Median % error</th>
          </tr>
        </thead>
        <tbody>
          {rows.map(([n, s]) => (
            <tr key={n} className="border-t border-slate-100 text-slate-700">
              <td className="py-3 pr-4 font-medium text-slate-900">{n}</td><td className="pr-4">{inr(s.mae)}</td><td className="pr-4">{inr(s.rmse)}</td><td className="pr-4">{s.r2.toFixed(2)}</td><td>{s.mdape.toFixed(1)}%</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default function Insights() {
  const [d, setD] = useState<Info | null>(null);
  const [err, setErr] = useState("");
  useEffect(() => { api<Info>("/model-info").then(setD).catch(e => setErr(e.message)); }, []);
  if (!d) return <div className="card text-sm text-slate-500" role={err ? "alert" : "status"}>{err || "Loading model details…"}</div>;
  return (
    <div className="space-y-6">
      <div className="mb-8">
        <p className="eyebrow">How the estimate is built</p>
        <h1 className="page-title">Model insights</h1>
        <p className="mt-3 text-sm leading-6 text-slate-600">Validation results and the signals that shape each valuation.</p>
      </div>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[
          ["Listings used", d.rows.toLocaleString("en-IN")],
          ["Active model", d.served_model],
          ["Test-set MAE", inr(d.test.mae)],
          ["Range coverage", `${(d.interval.test_coverage * 100).toFixed(1)}%`],
        ].map(([label, value]) => (
          <div key={label} className="card !p-5">
            <p className="text-sm text-slate-500">{label}</p>
            <p className="mt-2 truncate text-xl font-semibold tracking-tight text-slate-950">{value}</p>
          </div>
        ))}
      </div>
      <Table title="5-fold cross-validation" rows={Object.entries(d.cv)} />
      <Table title="Held-out test set" rows={[[d.served_model, d.test], ["Baseline: median of model + year", d.baseline_test]]} />
      <section className="card">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="font-semibold text-slate-950">Price range reliability</h2>
          <span className="text-2xl font-semibold tabular-nums text-emerald-800">{(d.interval.test_coverage * 100).toFixed(1)}%</span>
        </div>
        <p className="mt-2 text-sm leading-6 text-slate-600">The 80% price range contained the listed price for this share of test cars.</p>
      </section>
      <section className="card">
        <h2 className="mb-5 font-semibold text-slate-950">Feature importance</h2>
        <div className="space-y-4">
          {Object.entries(d.importance).map(([k, v]) => (
            <div key={k}>
              <div className="flex justify-between gap-4 text-sm">
                <span className="text-slate-700">{k}</span><span className="tabular-nums text-slate-500">{(v * 100).toFixed(1)}%</span>
              </div>
              <div className="mt-2 h-2 overflow-hidden rounded-full bg-slate-100">
                <div className="h-full rounded-full bg-emerald-700" style={{ width: `${v * 100}%` }} />
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
