"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { api, setToken } from "@/lib/api";

export default function Login() {
  const router = useRouter();
  const [mode, setMode] = useState<"login" | "register">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [err, setErr] = useState("");
  async function submit(e: React.FormEvent) {
    e.preventDefault(); setErr("");
    try {
      const { token } = await api<{ token: string }>(`/auth/${mode}`, { method: "POST", body: JSON.stringify({ email, password }) });
      setToken(token); router.push("/dashboard");
    } catch (x) { setErr((x as Error).message); }
  }
  return (
    <div className="mx-auto max-w-md">
      <div className="mb-6 text-center">
        <p className="eyebrow">AutoValue account</p>
        <h1 className="page-title !mt-2 text-3xl">{mode === "login" ? "Welcome back" : "Create your account"}</h1>
        <p className="mt-2 text-sm text-slate-600">{mode === "login" ? "Log in to access your saved valuations." : "Save estimates and come back to them anytime."}</p>
      </div>
      <div className="card">
        <form onSubmit={submit} className="space-y-4">
          <label className="block text-sm font-medium text-slate-700">
            Email address
            <input className="input mt-1.5" type="email" autoComplete="email" required value={email} onChange={e => setEmail(e.target.value)} />
          </label>
          <label className="block text-sm font-medium text-slate-700">
            Password
            <input className="input mt-1.5" type="password" autoComplete={mode === "login" ? "current-password" : "new-password"} minLength={8} required value={password} onChange={e => setPassword(e.target.value)} />
            <span className="mt-1.5 block text-xs font-normal text-slate-500">At least 8 characters</span>
          </label>
          {err && <p className="rounded-xl bg-rose-50 p-3 text-sm text-rose-800" role="alert">{err}</p>}
          <button className="btn w-full">{mode === "login" ? "Log in" : "Create account"}</button>
        </form>
        <div className="mt-5 border-t border-slate-100 pt-4 text-center">
          <button className="text-sm font-medium text-emerald-800 hover:text-emerald-900" onClick={() => setMode(mode === "login" ? "register" : "login")}>
            {mode === "login" ? "New here? Create an account" : "Already registered? Log in"}
          </button>
        </div>
      </div>
    </div>
  );
}
