import { getOverviewSummary } from "@/src/lib/queries/overview";
import SummaryCardRow from "@/src/ui/user/projects/summary-row";

export default async function OverviewLayout({ userId, }: { userId: string; }) {
  const summary = await getOverviewSummary(userId);

  return (
    <SummaryCardRow data={summary} />
  )
}
