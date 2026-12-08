import { redirect } from "next/navigation";

import { PageHeaderCard } from "@/components/ui/page-header";
import { formatDate } from "@/lib/timeHelpers/time-helpers";
import { AccountSettings } from "@/ui/user/account/AccountSettings";

export const dynamic = "force-dynamic";

export default async function AccountSettingsPage() {
  const [{ getAuthedUser }] = await Promise.all([
    import("@/lib/authentication/get-authed-user"),
  ]);

  const user = await getAuthedUser();

  if (!user) {
    redirect("/auth/login");
  }

  return (
    <div className="space-y-8 p-8 font-sans">
      <PageHeaderCard
        eyebrow="Account"
        title="Account Settings"
        description="Manage your profile, notification preferences and password."
        metaLabel="Member since"
        metaValue={formatDate(user.createdAt)}
      />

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
    </div>
  );
}
