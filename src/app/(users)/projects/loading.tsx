import OverviewLayoutSkeleton from "@/src/ui/user/projects/overview-page/overview-skeleton";

export default function Loading() {
  return (
    <section className="flex flex-col overflow-y-auto p-4 text-white">
      <div className="border-b border-neutral-600 p-4">
        <div className="h-10 w-48 bg-neutral-700 rounded animate-pulse" />
      </div>

      <OverviewLayoutSkeleton />
    </section>
  );
}
