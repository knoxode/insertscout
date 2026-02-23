import NavLinks from "@/src/ui/user/projects/nav-links";
import LogOut from "@/src/ui/user/projects/logout";
import BrandHeader from "@/src/ui/brand/BrandHeader";

export default function NavBar() {
  return (
    <div className="flex flex-col w-72 sticky top-0 self-start min-h-screen bg-neutral-900/80 border-r border-neutral-800 backdrop-blur-sm">
      {/*Top Section*/}
      {/* p-4 is setting the padding for the top section, which is the internal spacing */}
      <div className="border-b border-neutral-800 text-white px-2 py-4">
        < BrandHeader size="compact" />
      </div>
      {/*Links Section*/}
      <div className="flex-auto">
        <NavLinks />
      </div>
      <LogOut />
    </div>
  )
}
