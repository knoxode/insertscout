import {
  acquireProjectLock,
  releaseProjectLock,
} from "@insertscout/db/operations/locks";

export async function withProjectLock<T>(
  projectId: string,
  fn: () => Promise<T>
): Promise<T> {
  const acquired = await acquireProjectLock(projectId);

  if (!acquired) {
    throw new Error(`Could not acquire lock for project ${projectId}`);
  }

  try {
    return await fn();
  } finally {
    await releaseProjectLock(projectId);
  }
}
