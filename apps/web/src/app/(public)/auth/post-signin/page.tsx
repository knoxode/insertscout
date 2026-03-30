import { redirect } from "next/navigation";

export default async function PostSignInPage() {
  const [{ getAuthedUser }, { checkOnboarding }] = await Promise.all([
    import("@/lib/authentication/get-authed-user"),
    import("@insertscout/db/operations/onboarding"),
  ]);

  const user = await getAuthedUser();

  if (!user) {
    redirect("/auth/login");
  }

  const onboarded = await checkOnboarding(user.id);

  redirect(onboarded ? "/overview" : "/onboarding");
}
