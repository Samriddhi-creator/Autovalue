const BASE = (process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000").replace(/\/$/, "");

export type Car = { brand: string; car: string; year: number; km: number; fuel: string; seller: string; transmission: string; owner: string };
export type Result = { price: number; low: number; high: number; asking_price: number | null;
  verdict: "below_range" | "within_range" | "above_range" | null; reasons: { feature: string; effect_pct: number }[] };
export type Options = { cars: Record<string, string[]>; years: [number, number]; fuel: string[]; seller: string[]; transmission: string[]; owner: string[] };

export const getToken = () => { try { return localStorage.getItem("token"); } catch { return null; } };
export const setToken = (t: string | null) => {
  try { t ? localStorage.setItem("token", t) : localStorage.removeItem("token"); } catch {}
  window.dispatchEvent(new Event("auth"));
};

export async function api<T>(path: string, init: RequestInit = {}): Promise<T> {
  const token = getToken();
  const res = await fetch(BASE + path, { ...init, headers: {
    "Content-Type": "application/json", ...(token ? { Authorization: `Bearer ${token}` } : {}) } });
  if (!res.ok) {
    if (res.status === 401 && token) setToken(null);
    const body = await res.json().catch(() => null);
    const d = body?.detail;
    throw new Error(Array.isArray(d) ? d.map((e: { msg: string }) => e.msg).join(". ") : d ?? res.statusText);
  }
  return res.status === 204 ? (undefined as T) : res.json();
}

export const inr = (n: number) => "₹" + (n / 100000).toFixed(2) + " lakh";
