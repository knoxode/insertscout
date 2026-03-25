import { DataTable } from "@/ui/data-table/DataTable";
import { RecentJobRow } from "@insertscout/core/types";
import { recentJobsColumns } from "@/ui/user/projects/overview-page/recentjobs-columns";

export default function RecentJobsTable({
  data,
}: {
  data: RecentJobRow[];
}) {
  return (
    <DataTable
      title="Recent Job Activity"
      columns={recentJobsColumns}
      data={data}
      searchable={false}
    />
  );
}
