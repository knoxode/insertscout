"use server";

import getJBrowseData from "@insertscout/core/visualise/getJBrowseData";
import { headers } from "next/headers";
import { buildJBrowseConfigFromData } from "./jbrowseConfig";

export async function buildJBrowseConfig(jobId: string) {
  const [{ getAuth }] = await Promise.all([
    import("@/lib/authentication/auth"),
  ]);

  const auth = getAuth();

  const session = await auth.api.getSession({
    headers: await headers(),
  });
  if (!session?.user) return null;

  const configData = await getJBrowseData(session.user.id, jobId);

  return buildJBrowseConfigFromData(configData);
}
