import { cache } from "react";
import { headers } from "next/headers";

export const getAuthedUser = cache(async () => {
  const [{ getAuth }, { getCurrentUserCore }] = await Promise.all([
    import("@/lib/authentication/auth"),
    import("@insertscout/core/users/getCurrent"),
  ]);

  const auth = getAuth();

  const session = await auth.api.getSession({
    headers: await headers(),
  });

  if (!session?.user) {
    return null;
  }

  const user = await getCurrentUserCore(session.user.id);
  return user ?? null;
});
