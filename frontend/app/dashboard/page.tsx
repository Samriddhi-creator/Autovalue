"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { api, getToken, inr, type Car, type Result } from "@/lib/api";

type Row = { id: number; car: Car; result: Result };

export default function Dashboard() {
  const [rows, setRows] = useState<Row[] | null>(null);
  const [state, setState] = useState<"loading" | "anon" | "ok">("loading");
  const [err, setErr] = useState("");
  useEffect(() => {
    if (!getToken()) return setState("anon");
    api<Row[]>("/me/predictions").then(r => { setRows(r); setState("ok"); }).catch(e => { setErr(e.message); setState(getToken() ? "ok" : "anon"); });
  }, []);
  async function remove(id: number) {
    try { await api(`/me/predictions/${id}`, { method: "DELETE" }); setRows(rs => rs!.filter(r => r.id !== id)); }
    catch (e) { setErr((e as Error).message); }
  }
  if (state === "loading") return <div className="card text-sm text-slate-500" role="status">Loading your saved valuations…</div>;
  if (state === "anon") {
    return (
      <section className="card mx-auto max-w-xl py-10 text-center sm:py-12">
        <p className="eyebrow">Your account</p>
        <h1 className="page-title !mt-3 text-2xl sm:text-3xl">Keep your estimates together</h1>
        <p className="mx-auto mt-3 max-w-md text-sm leading-6 text-slate-600">Log in to revisit valuations you have saved while comparing cars.</p>
        <Link className="btn mt-6 inline-flex" href="/login">Log in to continue</Link>
      </section>
    );
  }
  return (
    <>
      <div className="mb-8">
        <p className="eyebrow">Your account</p>
        <h1 className="page-title">Saved valuations</h1>
        <p className="mt-3 text-sm leading-6 text-slate-600">Estimates you’ve saved for later.</p>
      </div>
      {err && <p className="mb-4 rounded-xl bg-rose-50 p-3 text-sm text-rose-800" role="alert">{err}</p>}
      {rows?.length === 0 && (
        <section className="card py-10 text-center">
          <p className="font-medium text-slate-900">No saved estimates yet</p>
          <p className="mt-2 text-sm text-slate-600">Start with a car you’re considering.</p>
          <Link className="btn mt-5 inline-flex" href="/">Value a car</Link>
        </section>
      )}
      <div className="space-y-3">
        {rows?.map(r => (
          <article key={r.id} className="card flex flex-col gap-4 !p-5 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="font-semibold text-slate-950">{r.car.car} <span className="font-normal text-slate-500">({r.car.year})</span></p>
              <p className="mt-1 text-sm text-slate-600">{r.car.km.toLocaleString("en-IN")} km driven</p>
            </div>
            <div className="flex items-center justify-between gap-6 sm:justify-end">
              <div className="sm:text-right">
                <p className="text-xs text-slate-500">Estimated range</p>
                <p className="mt-1 text-sm font-semibold tabular-nums text-slate-900">{inr(r.result.low)} – {inr(r.result.high)}</p>
              </div>
              <button className="rounded-lg px-3 py-2 text-sm font-medium text-rose-700 hover:bg-rose-50" onClick={() => remove(r.id)}>Delete</button>
            </div>
          </article>
        ))}
      </div>
    </>
  );
}
