export type SummaryCardInfo = {
  label: string,
  value: number,
  statusColor: string,

}

export default function SummaryCard(SummaryCardInfo: SummaryCardInfo) {
  return (
    <div className="
      bg-neutral-900/70
      border border-neutral-700
      rounded-xl
      p-5
      flex flex-col
      justify-between
      min-h-[110px]
      hover:bg-neutral-900
      transition
    ">
      <div className="flex justify-between items-start">
        <p className="text-sm text-neutral-400">
          {SummaryCardInfo.label}
        </p>

        <span className={`text-xs font-medium ${SummaryCardInfo.statusColor}`}>
          ●
        </span>
      </div>

      <div className="mt-4">
        <p className="text-3xl font-semibold tracking-tight">
          {SummaryCardInfo.value}
        </p>
      </div>
    </div>
  );
}
