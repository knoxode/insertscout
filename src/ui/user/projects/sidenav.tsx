import NavLinks from "@/src/ui/user/projects/nav-links";
import LogOut from "@/src/ui/user/projects/logout";
export default function NavBar() {
  return (
    <div className="flex flex-col w-64 h-screen bg-tonal-10">
      {/*Top Section*/}
      {/* p-4 is setting the padding for the top section, which is the internal spacing */}
      <div className="border-b border-neutral-600 p-4">
        <h1 className="text-center text-lg font-semibold text-white">My Projects</h1>
      </div>
      {/*Links Section*/}
      <div className="flex-auto">
        <NavLinks />
      </div>
      <LogOut />
    </div>
  )
}
