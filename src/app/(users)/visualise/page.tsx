import { getCurrentUser } from '@/server-actions/auth/getCurrentUser';
import { getUserProjects } from 'server/queries/projects';
import { getCompletedProjectAggregate } from 'server/queries/getCompletedProjectAggregate';
import VisualisationPageClient from './VisualisationPageClient';

export default async function Page() {
  const user = await getCurrentUser();
  if (!user) throw new Error("Unauthorized");

  const { rows: projects } = await getUserProjects(user.id);

  const completedProjects = projects.filter(
    (p) => p.status === 'ANALYSIS_COMPLETE'
  );

  const aggregates = await Promise.all(
    completedProjects.map((p) =>
      getCompletedProjectAggregate(p.id, user.id)
    )
  );

  return <VisualisationPageClient projects={aggregates} />;
}
