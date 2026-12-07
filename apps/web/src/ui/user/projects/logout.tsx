"use client";

import { authClient } from "@/lib/authentication/auth-client";
import { useRouter } from "next/navigation";
import Image from "next/image";
import Link from "next/link";

type Props = {
  user: {
    name: string;
    email: string;
    image: string | null;
  };
};

function initials(name: string) {
  const parts = name.split(/\s+/).filter(Boolean).slice(0, 2);

  return (
    parts
      .map((part) => part[0]?.toUpperCase())
      .filter(Boolean)
      .join("") || "?"
  );
}

export default function LogOut({ user }: Props) {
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
    <div className="border-t border-neutral-800 p-3">
      <div className="flex items-center gap-3 rounded-md px-2 py-2">
        {user.image ? (
          <Image
            src={user.image}
            alt=""
            width={36}
            height={36}
            unoptimized
            className="h-9 w-9 shrink-0 rounded-full object-cover"
          />
        ) : (
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-neutral-800 text-sm font-semibold text-neutral-300">
            {initials(user.name)}
          </div>
        )}

        <div className="min-w-0 text-left">
          <p className="truncate text-sm font-medium text-neutral-200">
            {user.name}
          </p>
          <p className="truncate text-xs text-neutral-500">{user.email}</p>
        </div>
      </div>

      <div className="mt-1 space-y-1">
        <Link
          href="/account-settings"
          className="block rounded-md px-2 py-1.5 text-sm font-medium text-neutral-400 transition-colors hover:bg-neutral-800 hover:text-white"
        >
          Account Settings
        </Link>

        <button
          type="button"
          onClick={handleLogout}
          className="w-full rounded-md px-2 py-1.5 text-left text-sm font-medium text-neutral-400 transition-colors hover:bg-neutral-800 hover:text-red-400"
        >
          Log Out
        </button>
      </div>
    </div>
  );
}
