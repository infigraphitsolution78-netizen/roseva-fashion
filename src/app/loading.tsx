export default function Loading() {
  return (
    <div className="container-x py-10">
      <div className="skeleton h-10 w-64 rounded" />
      <div className="skeleton mt-4 h-64 w-full rounded-[var(--radius-card)]" />
      <div className="mt-10 grid grid-cols-2 gap-4 md:grid-cols-4">
        {Array.from({ length: 8 }).map((_, i) => <div key={i} className="skeleton aspect-[3/4] rounded-[var(--radius-card)]" />)}
      </div>
    </div>
  );
}
