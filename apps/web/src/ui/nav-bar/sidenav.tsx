import UserNavLinks from "@/ui/nav-bar/user";
import AdminNavLinks from "@/ui/nav-bar/admin";
import LogOut from "@/ui/user/projects/logout";
import BrandHeader from "@/ui/brand/BrandHeader";

export default function NavBar({
  userType = "user",
  canReviewOnboarding = false,
  user,
}: {
  userType?: string;
  canReviewOnboarding?: boolean;
  user: {
    name: string;
    email: string;
    image: string | null;
  };
}) {
  //Pull in admin sidebar if needed
  const LinksComponent = userType === "user" ? UserNavLinks : AdminNavLinks;

  return (
    <div className="flex flex-col w-72 sticky 
      top-0 self-start min-h-screen 
      bg-neutral-900/80 border-r 
      border-neutral-800 backdrop-blur-sm
      font-sans">
      {/*Top Section*/}
      {/* p-4 is setting the padding for the top section, which is the internal spacing */}
      <div className="border-b border-neutral-800 text-white px-2 py-4">
        <BrandHeader size="compact" />
      </div>
      {/*Links Section*/}
      <div className="flex-auto">
        <LinksComponent canReviewOnboarding={canReviewOnboarding} />
      </div>
      <LogOut user={user} />
    </div>
  );
}
