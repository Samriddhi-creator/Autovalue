import "./globals.css";
import Nav from "@/components/Nav";

export const metadata = { title: "AutoValue: Used car valuation", description: "Check if a used car listing is fairly priced" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="flex min-h-screen flex-col">
        <Nav />
        <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-8 sm:px-6 lg:py-12">{children}</main>
        <footer className="border-t border-slate-200 bg-white">
          <div className="mx-auto flex max-w-7xl flex-col gap-1 px-4 py-5 text-xs text-slate-500 sm:flex-row sm:items-center sm:justify-between sm:px-6">
            <span className="font-medium text-slate-700">AutoValue</span>
            <span>Independent estimates for more confident car buying.</span>
          </div>
        </footer>
      </body>
    </html>
  );
}
