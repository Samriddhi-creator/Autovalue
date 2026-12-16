"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { getToken, setToken } from "@/lib/api";

const links = [["/", "Valuation"], ["/compare", "Compare"], ["/analytics", "Analytics"], ["/insights", "Model insights"], ["/dashboard", "History"]];

export default function Nav() {
  const [authed, setAuthed] = useState(false);
  const [darkMode, setDarkMode] = useState(false);
  const pathname = usePathname();
  useEffect(() => {
    const sync = () => setAuthed(!!getToken());
    sync();
    window.addEventListener("auth", sync);
    return () => window.removeEventListener("auth", sync);
  }, []);

  useEffect(() => {
    const savedTheme = window.localStorage.getItem("autovalue-theme");
    const isDark = savedTheme === "dark";
    document.documentElement.classList.toggle("dark", isDark);
    setDarkMode(isDark);
  }, []);

  const toggleTheme = () => {
    const nextDarkMode = !darkMode;
    document.documentElement.classList.toggle("dark", nextDarkMode);
    window.localStorage.setItem("autovalue-theme", nextDarkMode ? "dark" : "light");
    setDarkMode(nextDarkMode);
  };

  const renderLinks = () => links.map(([href, label]) => {
    const active = pathname === href;
    return (
      <Link
        key={href}
        href={href}
        aria-current={active ? "page" : undefined}
        className={`shrink-0 rounded-lg px-3 py-2 text-sm font-medium transition ${
          active ? "bg-emerald-50 text-emerald-900" : "text-slate-600 hover:bg-slate-100 hover:text-slate-950"
        }`}
      >
        {label}
      </Link>
    );
  });

  return (
    <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur">
      <div className="mx-auto max-w-7xl px-4 py-3 sm:px-6">
        <div className="flex items-center gap-3">
          <Link href="/" className="flex shrink-0 items-center gap-2.5" aria-label="AutoValue home">
            <span className="flex size-9 items-center justify-center rounded-xl bg-emerald-800 text-xs font-bold tracking-wide text-white">AV</span>
            <span className="text-lg font-semibold tracking-tight text-slate-950">AutoValue</span>
          </Link>
          <nav aria-label="Main navigation" className="ml-4 hidden min-w-0 flex-1 items-center justify-center gap-1 overflow-x-auto md:flex">
            {renderLinks()}
          </nav>
          <div className="ml-auto flex shrink-0 items-center gap-2">
            <button
              type="button"
              className="btn-secondary px-3! py-2!"
              aria-label={`Switch to ${darkMode ? "light" : "dark"} mode`}
              aria-pressed={darkMode}
              onClick={toggleTheme}
            >
              {darkMode ? "Light mode" : "Dark mode"}
            </button>
            {authed ? (
              <button className="btn-secondary px-3! py-2!" onClick={() => setToken(null)}>Log out</button>
            ) : (
              <Link className="btn-secondary px-3! py-2!" href="/login">Log in</Link>
            )}
          </div>
        </div>
        <nav aria-label="Main navigation" className="mt-3 flex items-center gap-1 overflow-x-auto md:hidden">
          {renderLinks()}
        </nav>
      </div>
    </header>
  );
}
