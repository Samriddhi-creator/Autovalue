import Valuer from "@/components/Valuer";

export default function Compare() {
  return (<>
    <div className="mb-8">
      <p className="eyebrow">Side by side</p>
      <h1 className="page-title">Compare two cars</h1>
      <p className="mt-3 max-w-2xl text-sm leading-6 text-slate-600">Use the same details for both estimates to compare their expected market values.</p>
    </div>
    <div className="grid items-start gap-5 lg:grid-cols-2">
      <Valuer title="First car" save={false} />
      <Valuer title="Second car" save={false} />
    </div>
  </>);
}
