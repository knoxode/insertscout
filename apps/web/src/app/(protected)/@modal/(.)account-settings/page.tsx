import { redirect } from "next/navigation";

import { formatDate } from "@/lib/timeHelpers/time-helpers";
import { AccountSettings } from "@/ui/user/account/AccountSettings";
import { AccountSettingsDialog } from "@/ui/user/account/AccountSettingsDialog";

export const dynamic = "force-dynamic";

/**
 * Intercepted `/account-settings` render. Opening the route from inside the
 * app shows the settings as an overlay above the current page; loading the URL
 * directly still renders the full page from `(users)/account-settings`.
 */
export default async function InterceptedAccountSettingsPage() {
  const [{ getAuthedUser }] = await Promise.all([
    import("@/lib/authentication/get-authed-user"),
  ]);

  const user = await getAuthedUser();

  if (!user) {
    redirect("/auth/login");
  }

  return (
    <AccountSettingsDialog description="Manage your profile, notification preferences and password.">
      <p className="mb-4 text-xs uppercase tracking-widest text-neutral-500">
        Member since {formatDate(user.createdAt)}
      </p>

      <AccountSettings
        user={{
          name: user.name,
          email: user.email,
          emailVerified: user.emailVerified,
          emailPreference: user.userEmailPreference === "out" ? "out" : "in",
          image: user.image,
          roles: user.roles ?? [user.role],
        }}
      />
    </AccountSettingsDialog>
  );
}
