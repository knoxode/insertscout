import { getAuthedUser } from "@/lib/authentication/get-authed-user";
import { redirect } from "next/navigation";
import VisualisationPageClient from "./VisualisationPageClient";
import { getUserProjects } from "@insertscout/core/project/getUserProjects";
import { getCompletedProjectAggregate } from "@insertscout/core/project/getCompletedProjectAggregate";

type Props = {
  searchParams: Promise<{
    sampleId?: string;
  }>;
};

export default async function Page({ searchParams }: Props) {
  const [
    { getAuthedUser },
    { getUserProjects },
    { getCompletedProjectAggregate },
  ] = await Promise.all([
    import("@/lib/authentication/get-authed-user"),
    import("@insertscout/core/project/getUserProjects"),
    import("@insertscout/core/project/getCompletedProjectAggregate"),
  ]);
  const user = await getAuthedUser();

  if (!user) {
    redirect("/auth/login");
  }

  const resolvedSearchParams = await searchParams;

  const { rows: projects } = await getUserProjects(user.id);

  const completedProjects = projects.filter(
    (p) => p.status === "ANALYSIS_COMPLETE",
  );

  const aggregates = await Promise.all(
    completedProjects.map((p) => getCompletedProjectAggregate(p.id, user.id)),
  );

  const initialSampleId =
    typeof resolvedSearchParams.sampleId === "string"
      ? resolvedSearchParams.sampleId
      : null;

  return (
    <VisualisationPageClient
      projects={aggregates}
      initialSampleId={initialSampleId}
    />
  );
}
