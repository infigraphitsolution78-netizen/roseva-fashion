export default function ShopLoading() {
  return (
    <div className="container-x py-8">
      <div className="skeleton h-4 w-40 rounded" />
      <div className="skeleton mt-4 h-8 w-56 rounded" />
      <div className="mt-8 grid grid-cols-2 gap-x-3 gap-y-6 md:grid-cols-3 xl:grid-cols-4">
        {Array.from({ length: 8 }).map((_, i) => <div key={i}><div className="skeleton aspect-[3/4] rounded-[var(--radius-card)]" /><div className="skeleton mt-2 h-3 w-3/4 rounded" /></div>)}
      </div>
    </div>
  );
}
