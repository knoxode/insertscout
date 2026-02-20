"use client";

import { authClient } from "@/src/lib/authentication/auth-client";
import { useRouter } from "next/navigation";
import Link from "next/link";

export default function LogOut() {
  const router = useRouter();

  const handleLogout = async () => {
    try {
      await authClient.signOut();
      router.replace("/");
      router.refresh();
    } catch (error) {
      console.error("Logout failed:", error);
    }
  };

  return (
    <div className="border-t border-neutral-800 p-1 gap-4 text-center text-lg">
      <div className="
          py-1
          hover:bg-neutral-800
          rounded-md
        ">
        <Link
          href="/account-settings"
          className="
          block
          font-medium
          text-neutral-400
          hover:text-white
          transition-colors
        "
        >
          Account Settings
        </Link>
      </div>

      <div className="
          py-1
          hover:bg-neutral-800
          rounded-md
        ">
        <button
          onClick={handleLogout}
          className="
          w-full
          font-medium
          text-neutral-400
          hover:text-red-400
          transition-colors
        ">
          Log Out
        </button>

      </div>
    </div>
  );
}
