import { getUserProjectsRaw } from "@insertscout/db/queries/views";
import type { ProjectSummary } from "../types";

type PaginationOptions = {
  page?: number;
  pageSize?: number;
  search?: string;
  includeDeleted?: boolean;
};

export async function getUserProjects(
  userId: string,
  options?: PaginationOptions
) {
  const { rows, totalCount, page, pageSize } =
    await getUserProjectsRaw(userId, options);

  const mapped: ProjectSummary[] = rows.map((r) => {
    const latestStartedRaw = r.latestJobStartedAt;

    return {
      id: String(r.id),
      name: String(r.name),
      description: r.description ?? null,
      status: r.status,
      sampleCount: Number(r.sampleCount ?? 0),
      latestJobStatus: r.latestJobStatus ?? null,
      latestJobStartedAt:
        latestStartedRaw instanceof Date
          ? latestStartedRaw.toISOString()
          : latestStartedRaw
            ? String(latestStartedRaw)
            : null,
      createdAt:
        r.createdAt instanceof Date
          ? r.createdAt.toISOString()
          : String(r.createdAt),
    };
  });

  return {
    rows: mapped,
    totalCount,
    page,
    pageSize,
  };
}

