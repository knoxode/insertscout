import { deleteAccountData } from "@insertscout/db/operations/users";
import { logger } from "@insertscout/logger";
import { storageProvider } from "@insertscout/storage";

export type DeleteAccountResult = {
  filesRemoved: number;
  filesFailed: number;
};

export async function deleteAccount(
  userId: string
): Promise<DeleteAccountResult> {
  const startTime = Date.now();
  const { storedPaths } = await deleteAccountData(userId);

  let filesRemoved = 0;
  let filesFailed = 0;

  for (const path of storedPaths) {
    try {
      await storageProvider.delete(path);
      filesRemoved += 1;
    } catch (error) {
      filesFailed += 1;
      logger.warn(
        { event: "account.delete.file.failed", path, error },
        "Account deleted, but a stored file could not be removed"
      );
    }
  }

  logger.info(
    {
      event: "account.delete.completed",
      userId,
      filesRemoved,
      filesFailed,
      durationMs: Date.now() - startTime,
    },
    "Account deleted"
  );

  return { filesRemoved, filesFailed };
}
