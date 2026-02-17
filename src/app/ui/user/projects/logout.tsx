import Link from "next/link";

function AccountSettingsBtn() {
  return (
    <div className="w-1/2 border-r border-neutral-600">
      <h1 className="text-center text-sm font-semibold text-white">
        <a
          key="1"
          href="/fakeaccountsettings"
        >
          Account Settings
        </a>
      </h1>
    </div>
  )
}

function LogOutBtn() {
  return (

    <div className="w-1/2">
      <h1 className="text-center text-sm font-semibold text-white">
        <a
          key="1"
          href="/fakelogoutloc"
        >
          Logout
        </a>
      </h1>
    </div>
  )

}

export default async function LogOut() {
  return (
    <div className="flex flex-row p-3 border-t items-center border-neutral-600">
      {/*Centers the contents of each child div*/}
      {/* Account */}
      < AccountSettingsBtn />
      {/* Sign out */}
      < LogOutBtn />
    </div>
  )
}
