\"use client";
import Image from "next/image";
import { useEffect, useState } from "react";
import { api, inr, type Options, type Result } from "@/lib/api";

const brandImages: Record<string, string> = {
  Ambassador: "Ambassador.jpg",
  Audi: "audi.jpg",
  BMW: "BMW.jpg",
  Chevrolet: "chevrolet.jpg",
  Daewoo: "daewo.jpg",
  Datsun: "dastun.jpg",
  Fiat: "fiat.jpg",
  Force: "force.jpg",
  Ford: "ford.jpg",
  Honda: "honda.jpg",
  Hyundai: "hyundai.jpg",
  Isuzu: "isuzu.jpg",
  Jaguar: "jaguar.jpg",
  Jeep: "jeep.jpg",
  Kia: "kia.jpg",
  Land: "Land.jpg",
  MG: "MG.jpg",
  Mahindra: "Mahindra.jpg",
  Maruti: "Maruti.jpg",
  "Mercedes-Benz": "Mercedes Benz.jpg",
  Mitsubishi: "mitsubishi.jpg",
  Nissan: "Nissan.jpg",
  OpelCorsa: "Opel Corsa.jpg",
  Renault: "Renault.jpg",
  Skoda: "Skoda.jpg",
  Tata: "TATA .jpg",
  Toyota: "Toyota.jpg",
  Volkswagen: "Volswagen.jpg",
  Volvo: "Volvo.jpg",
};

function isNonEmptyStringArray(value: unknown): value is string[] {
  return (
    Array.isArray(value) &&
    value.length > 0 &&
    value.every((item) => typeof item === "string" && item.trim().length > 0)
  );
}

function normalizeYears(value: unknown): [number, number] | null {
  if (!Array.isArray(value) || value.length === 0) return null;
  if (!value.every((y) => typeof y === "number" && Number.isInteger(y))) return null;

  const min = Math.min(...value);
  const max = Math.max(...value);
  return min <= max ? [min, max] : null;
}

function parseOptionsResponse(value: unknown): { ok: true; data: Options } | { ok: false; reason: string } {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    return { ok: false, reason: "response is not a JSON object" };
  }

  const raw = value as Record<string, unknown>;
  const { cars, years } = raw;

  if (typeof cars !== "object" || cars === null || Array.isArray(cars)) {
    return { ok: false, reason: "`cars` must be an object mapping brand -> model[]" };
  }

  const carEntries = Object.entries(cars as Record<string, unknown>);
  if (
    carEntries.length === 0 ||
    !carEntries.every(([brand, models]) => brand.trim().length > 0 && isNonEmptyStringArray(models))
  ) {
    return { ok: false, reason: "`cars` must have non-empty brand keys and non-empty string[] models" };
  }

  const normalizedYears = normalizeYears(years);
  if (!normalizedYears) {
    return { ok: false, reason: "`years` must be a non-empty array of integers" };
  }

  for (const field of ["fuel", "seller", "transmission", "owner"] as const) {
    if (!isNonEmptyStringArray(raw[field])) {
      return { ok: false, reason: `\`${field}\` must be a non-empty string[]` };
    }
  }

  return {
    ok: true,
    data: {
      ...(raw as Omit<Options, "cars" | "years">),
      cars: cars as Record<string, string[]>,
      years: normalizedYears,
    },
  };
}

const verdicts = {
  below_range: ["Below the expected range. Could be a deal, but inspect it carefully.", "bg-sky-50 text-sky-800"],
  within_range: ["Within the expected price range.", "bg-emerald-50 text-emerald-800"],
  above_range: ["Above the expected range. Likely overpriced.", "bg-rose-50 text-rose-800"],
};

export default function Valuer({ title, save = true }: { title: string; save?: boolean }) {
  const [o, setO] = useState<Options | null>(null);
  const [f, setF] = useState<Record<string, string>>({
    brand: "Maruti",
    car: "Maruti Swift VDI",
    year: "2016",
    km: "60000",
    fuel: "Diesel",
    seller: "Individual",
    transmission: "Manual",
    owner: "First Owner",
    asking: "",
  });
  const [r, setR] = useState<Result | null>(null);
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let active = true;
    api<unknown>("/options")
      .then((data) => {
        const parsed = parseOptionsResponse(data);
        if (!parsed.ok) {
          throw new Error(
            `The /options API returned an unexpected response (${parsed.reason}). Check that the deployed backend matches this frontend.`
          );
        }

        const brand = parsed.data.cars.Maruti ? "Maruti" : Object.keys(parsed.data.cars).sort()[0];
        const defaultYear = String(
          Math.min(Math.max(2016, parsed.data.years[0]), parsed.data.years[1])
        );

        if (active) {
          setF((current) => ({
            ...current,
            brand,
            car: parsed.data.cars[brand][0],
            year: defaultYear,
          }));
          setO(parsed.data);
        }
      })
      .catch((error: unknown) => {
        if (!active) return;
        setErr(
          error instanceof TypeError
            ? "Can't reach the API. Check the backend URL and CORS settings."
            : error instanceof Error
              ? error.message
              : "Could not load car options."
        );
      });
    return () => {
      active = false;
    };
  }, []);

  if (!o) {
    return (
      <div className={`card text-sm ${err ? "text-rose-700" : "text-slate-500"}`} role={err ? "alert" : "status"}>
        {err || "Loading car options…"}
      </div>
    );
  }

  const set = (k: string, v: string) => {
    setR(null);
    setF(k === "brand" ? { ...f, brand: v, car: o.cars[v][0] } : { ...f, [k]: v });
  };

  const select = (k: string, label: string, items: string[]) => (
    <label className="text-sm">
      <span className="mb-1 block text-slate-600">{label}</span>
      <select className="input" value={f[k]} onChange={(e) => set(k, e.target.value)}>
        {items.map((x) => (
          <option key={x}>{x}</option>
        ))}
      </select>
    </label>
  );

  const num = (k: string, label: string, min: number, max: number, required = true) => (
    <label className="text-sm">
      <span className="mb-1 block text-slate-600">{label}</span>
      <input
        className="input"
        type="number"
        min={min}
        max={max}
        required={required}
        value={f[k]}
        onChange={(e) => set(k, e.target.value)}
      />
    </label>
  );

  const brandImage = brandImages[f.brand];

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setErr("");
    setR(null);
    const { asking, ...rest } = f;
    try {
      setR(
        await api<Result>(`/predict?save=${save}`, {
          method: "POST",
          body: JSON.stringify({
            ...rest,
            year: +f.year,
            km: +f.km,
            asking_price: asking ? +asking : null,
          }),
        })
      );
    } catch (x) {
      setErr((x as Error).message);
    }
    setBusy(false);
  }

  return (
    <div className="card">
      <h2 className="mb-4 font-semibold">{title}</h2>
      <form onSubmit={submit} className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        {select("brand", "Brand", Object.keys(o.cars).sort())}
        {select("car", "Model", o.cars[f.brand])}
        <div className="col-span-1 overflow-hidden rounded-xl bg-slate-50 p-2 sm:col-span-2">
          {brandImage ? (
            <Image
              src={`/Cars/${encodeURIComponent(brandImage)}`}
              alt={`${f.brand} car`}
              width={640}
              height={360}
              className="h-36 w-full object-contain"
            />
          ) : (
            <p className="flex h-40 items-center justify-center text-sm text-slate-500">
              No photo available for {f.brand}
            </p>
          )}
        </div>
        {num("year", "Year", o.years[0], o.years[1])}
        {num("km", "Kilometres driven", 100, 500000)}
        {select("fuel", "Fuel", o.fuel)}
        {select("transmission", "Transmission", o.transmission)}
        {select("owner", "Ownership", o.owner)}
        {select("seller", "Seller", o.seller)}
        <div className="col-span-1 sm:col-span-2">
          {num("asking", "Asking price in ₹ (optional)", 1, 100000000, false)}
        </div>
        <button className="btn col-span-1 sm:col-span-2" disabled={busy}>
          {busy ? "Calculating…" : "Get valuation"}
        </button>
      </form>
      {err && (
        <p className="mt-4 rounded-xl bg-rose-50 p-3 text-sm text-rose-800" role="alert">
          {err}
        </p>
      )}
      {r && (
        <div className="mt-6 space-y-4">
          <div className="rounded-2xl bg-slate-50 p-5">
            <p className="text-sm font-medium text-slate-500">Estimated market value</p>
            <p className="mt-1 text-3xl font-semibold tracking-tight text-slate-950">{inr(r.price)}</p>
            <p className="mt-1 text-sm text-slate-600">
              Expected range: {inr(r.low)} to {inr(r.high)}
            </p>
          </div>
          {r.verdict && (
            <p className={`rounded-lg p-3 text-sm ${verdicts[r.verdict][1]}`}>{verdicts[r.verdict][0]}</p>
          )}
          <div>
            <p className="mb-2 text-sm font-medium">Top factors in this estimate</p>
            {r.reasons.map((x) => (
              <div key={x.feature} className="flex justify-between border-t border-slate-100 py-2 text-sm">
                <span>{x.feature}</span>
                <span className={x.effect_pct >= 0 ? "text-emerald-700" : "text-rose-700"}>
                  {x.effect_pct >= 0 ? "+" : ""}
                  {x.effect_pct}%
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}