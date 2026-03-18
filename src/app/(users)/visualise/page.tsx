import { getCurrentUser } from '@/server-actions/auth/getCurrentUser';
import { getUserProjects } from 'server/queries/projects';
import { getCompletedProjectAggregate } from 'server/queries/getCompletedProjectAggregate';
import VisualisationPageClient from './VisualisationPageClient';

type Props = {
  searchParams: Promise<{
    sampleId?: string;
  }>;
};

export default async function Page({ searchParams }: Props) {
  const user = await getCurrentUser();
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
