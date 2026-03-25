import { acquireProjectLock, releaseProjectLock, } from "@insertscout/db/operations/locks";
export async function withProjectLock(projectId, fn) {
    const acquired = await acquireProjectLock(projectId);
    if (!acquired) {
        throw new Error(`Could not acquire lock for project ${projectId}`);
    }
    try {
        return await fn();
    }
    finally {
        await releaseProjectLock(projectId);
    }
}
