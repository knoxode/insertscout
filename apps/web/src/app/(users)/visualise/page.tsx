import { headers } from "next/headers";
import { redirect } from 'next/navigation';
import VisualisationPageClient from './VisualisationPageClient';

type Props = {
  searchParams: Promise<{
    sampleId?: string;
  }>;
};

export default async function Page({ searchParams }: Props) {

  const [{ getAuth }, { getCurrentUserCore }, { getUserProjects }, { getCompletedProjectAggregate }] = await Promise.all([
    import("@/lib/authentication/auth"),
    import("@insertscout/core/users/getCurrent"),
    import("@insertscout/core/project/getUserProjects"),
    import("@insertscout/core/project/getCompletedProjectAggregate")
  ]);

  const auth = getAuth();

  const session = await auth.api.getSession({
    headers: await headers(),
  });

  if (!session?.user) {
    redirect("/auth/login");
  };

  const user = await getCurrentUserCore(session!.user.id);
  if (!user) throw new Error("Unauthorized");

  const resolvedSearchParams = await searchParams;

  const { rows: projects } = await getUserProjects(user.id);

  const completedProjects = projects.filter(
    (p) => p.status === 'ANALYSIS_COMPLETE'
  );

  const aggregates = await Promise.all(
    completedProjects.map((p) =>
      getCompletedProjectAggregate(p.id, user.id)
    )
  );

  const initialSampleId =
    typeof resolvedSearchParams.sampleId === 'string'
      ? resolvedSearchParams.sampleId
      : null;

  return (
    <VisualisationPageClient
      projects={aggregates}
      initialSampleId={initialSampleId}
    />
  );
}
