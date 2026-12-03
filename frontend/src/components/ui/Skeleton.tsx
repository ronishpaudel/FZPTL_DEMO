export function Skeleton({ className = "h-4 w-full" }: { className?: string }) {
  return <div className={`animate-pulse rounded-md bg-[#E9E7E0] ${className}`} aria-hidden="true" />;
}

export function CardSkeleton() {
  return (
    <div className="overflow-hidden rounded-xl border border-[#E4E2DC] bg-white">
      <Skeleton className="aspect-[16/9] w-full rounded-none" />
      <div className="p-5 space-y-3.5">
        <div className="flex items-center justify-between">
          <Skeleton className="h-5 w-24 rounded-full" />
          <Skeleton className="h-5 w-16 rounded-full" />
        </div>
        <Skeleton className="h-6 w-3/4" />
        <div className="space-y-2">
          <Skeleton className="h-4 w-full" />
          <Skeleton className="h-4 w-5/6" />
        </div>
        <div className="pt-2 flex items-center justify-between border-t border-[#F0EFEA]">
          <Skeleton className="h-6 w-24" />
          <Skeleton className="h-9 w-28 rounded-lg" />
        </div>
      </div>
    </div>
  );
}

export function TableSkeleton({
  rows = 5,
  columns = 5,
}: {
  rows?: number;
  columns?: number;
}) {
  const colWidths = ["w-44", "w-24", "w-20", "w-20", "w-24", "w-32"];
  return (
    <div
      className="overflow-hidden rounded-xl border border-[#E4E2DC] bg-white"
      aria-busy="true"
      aria-label="Loading table content"
    >
      <div className="grid grid-flow-col auto-cols-fr gap-4 border-b border-[#E4E2DC] bg-[#FAF9F5] px-5 py-3.5">
        {Array.from({ length: columns }).map((_, colIdx) => (
          <Skeleton
            key={colIdx}
            className={`h-3.5 ${colIdx === columns - 1 ? "ml-auto w-16" : "w-20"}`}
          />
        ))}
      </div>
      <div className="divide-y divide-[#F0EFEA]">
        {Array.from({ length: rows }).map((_, rowIdx) => (
          <div
            key={rowIdx}
            className="grid grid-flow-col auto-cols-fr items-center gap-4 px-5 py-4"
          >
            {Array.from({ length: columns }).map((_, colIdx) => {
              const widthClass = colWidths[colIdx % colWidths.length];
              return (
                <div
                  key={colIdx}
                  className={colIdx === columns - 1 ? "flex justify-end gap-2" : "space-y-1.5"}
                >
                  {colIdx === 0 ? (
                    <>
                      <Skeleton className="h-4 w-44 max-w-full" />
                      <Skeleton className="h-3 w-56 max-w-full" />
                    </>
                  ) : colIdx === columns - 1 ? (
                    <Skeleton className="h-8 w-24 rounded-lg" />
                  ) : (
                    <Skeleton className={`h-4 ${widthClass} max-w-full`} />
                  )}
                </div>
              );
            })}
          </div>
        ))}
      </div>
    </div>
  );
}
