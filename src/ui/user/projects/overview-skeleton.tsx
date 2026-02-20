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

function SummaryCardRow() {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 pt-6">
      {Array.from({ length: 4 }).map((_, i) => (
        <SummaryCardSkeleton key={i} />
      ))}
    </div>
  )
}

export default function OverviewLayoutSkeleton() {
  return (
    <SummaryCardRow />
  )
}
