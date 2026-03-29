import { redirect } from "next/navigation";

export default async function DashboardPage() {
  const [{ getAuthedUser }] = await Promise.all([
    import("@/lib/authentication/get-authed-user"),
  ]);
  const user = getAuthedUser();

  if (!user) {
    redirect("/auth/login");
  }
  return (
    <>
      <div>Admin dashboard.</div>;
    </>
  );
}
