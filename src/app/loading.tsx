export default function Loading() {
  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-6 animate-pulse">
      <div className="h-8 w-56 bg-emerald-100/80 rounded-xl" />
      <div className="h-4 w-80 max-w-full bg-slate-200/80 rounded-lg" />
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2">
        <div className="h-48 bg-white rounded-2xl border border-[#dbe7e1]" />
        <div className="h-48 bg-white rounded-2xl border border-[#dbe7e1]" />
        <div className="h-48 bg-white rounded-2xl border border-[#dbe7e1]" />
      </div>
    </div>
  );
}
