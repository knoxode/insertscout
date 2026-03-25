function SummaryCardSkeleton() {
  return (
    <div
      className="
        bg-neutral-900/70
        border border-neutral-700
        rounded-xl
        p-5
        flex flex-col
        justify-between
        min-h-[110px]
        animate-pulse
      "
    >
      <div className="flex justify-between items-start">
        <div className="h-4 w-24 bg-neutral-700 rounded" />
        <div className="h-3 w-3 bg-neutral-700 rounded-full" />
      </div>

      <div className="mt-4">
        <div className="h-8 w-16 bg-neutral-600 rounded" />
      </div>
    </div>
  );
}

function SummaryCardRowSkeleton() {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 pt-6">
      {Array.from({ length: 4 }).map((_, i) => (
        <SummaryCardSkeleton key={i} />
      ))}
    </div>
  )
}

function TableSkeleton({
  title,
  columns = 5,
  rows = 4,
}: {
  title: string;
  columns?: number;
  rows?: number;
}) {
  return (
    <div
      className="
        bg-neutral-900/70
        border border-neutral-700
        rounded-xl
        overflow-hidden
        animate-pulse
      "
    >
      {/* Header */}
      <div className="px-6 py-4 border-b border-neutral-800 flex items-center justify-between">
        <div className="h-5 w-40 bg-neutral-700 rounded" />
        <div className="h-8 w-28 bg-neutral-700 rounded-md" />
      </div>

      {/* Table */}
      <div className="p-4">
        <table className="w-full table-fixed text-sm">
          <thead>
            <tr>
              {Array.from({ length: columns }).map((_, i) => (
                <th key={i} className="pb-2">
                  <div className="h-3 w-20 bg-neutral-700 rounded" />
                </th>
              ))}
            </tr>
          </thead>

          <tbody>
            {Array.from({ length: rows }).map((_, rowIdx) => (
              <tr key={rowIdx} className="border-t border-neutral-800">
                {Array.from({ length: columns }).map((_, colIdx) => (
                  <td key={colIdx} className="py-4">
                    <div className="h-4 w-24 bg-neutral-700 rounded" />
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export default function OverviewLayoutSkeleton() {
  return (
    <section className="flex flex-col gap-6 p-4 text-white">
      {/* Summary cards */}
      <SummaryCardRowSkeleton />

      {/* Projects table skeleton */}
      <TableSkeleton title="Active Projects" columns={6} rows={4} />

      {/* Recent jobs table skeleton */}
      <TableSkeleton title="Recent Job Activity" columns={10} rows={5} />
    </section>
  );
}
