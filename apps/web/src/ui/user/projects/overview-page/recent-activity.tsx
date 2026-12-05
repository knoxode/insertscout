import { Card, CardContent } from "@/components/ui/card";
import { DataTable } from "@/components/ui/DataTable";
import { recentJobsColumns } from "@/ui/user/projects/overview-page/recentjobs-columns";
import type { RecentJobRow } from "@insertscout/core/types";

export default function RecentJobsTable({ data }: { data: RecentJobRow[] }) {
  return (
    <DataTable
      title="Recent Job Activity"
      columns={recentJobsColumns}
      data={data}
      searchable={false}
    />
  );
}
