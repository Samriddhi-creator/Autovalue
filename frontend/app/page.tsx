import Valuer from "@/components/Valuer";
import Link from "next/link";

export default function Home() {
  return (
    <div className="grid items-start gap-8 lg:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)] lg:gap-12">
      <section className="py-2 sm:py-6 lg:sticky lg:top-32">
        <p className="eyebrow">A better-informed car purchase</p>
        <h1 className="mt-4 max-w-xl text-4xl font-semibold leading-tight tracking-tight text-slate-950 sm:text-5xl">
          Find out what a used car is really worth.
        </h1>
        <p className="mt-5 max-w-lg text-base leading-7 text-slate-600">
          Get a data-backed estimate in a few steps. Choose a car, add its details, and see how the asking price compares.
        </p>
        <div className="mt-7 flex flex-wrap gap-3">
          <a href="#valuation" className="btn">Check a car’s value</a>
          <Link href="/compare" className="btn-secondary">Compare two cars</Link>
        </div>
        <div className="mt-10 border-t border-slate-200 pt-6">
          <p className="text-sm font-semibold text-slate-900">Built on real listing data</p>
          <p className="mt-2 max-w-lg text-sm leading-6 text-slate-600">
            Estimates use historical CarDekho listings for model years through 2020. Treat the result as a guide, not a substitute for an inspection.
          </p>
        </div>
      </section>
      <section id="valuation" className="scroll-mt-28">
        <Valuer title="Start your estimate" />
      </section>
    </div>
  );
}