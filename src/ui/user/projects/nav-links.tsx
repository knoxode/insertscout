"use client";

import { usePathname } from "next/navigation";
import {
  HomeIcon,
  WrenchScrewdriverIcon,
  ChartBarSquareIcon,
  BookOpenIcon,
} from "@heroicons/react/24/outline";

const links = [
  { name: "Overview", href: "/projects", icon: HomeIcon },
  {
    name: "Upload Your Reference Genomes",
    href: "/uploads/reference",
    icon: WrenchScrewdriverIcon,
  },
  {
    name: "Browse Your Reference Genomes",
    href: "/uploads/reference",
    icon: BookOpenIcon,
  },
  {
    name: "Visualise Results",
    href: "/projects/visualise",
    icon: ChartBarSquareIcon,
  },
];

export default function NavLinks() {
  const pathname = usePathname();

  return (
    <div className="flex flex-col gap-1 px-3 py-4">
      {links.map((link) => {
        const LinkIcon = link.icon;
        const isActive = pathname === link.href;

        return (
          <a
            key={link.name}
            href={link.href}
            className={`
              flex items-center gap-3 px-3 py-2 rounded-lg
              text-lg font-medium transition-colors
              ${isActive
                ? "bg-neutral-800 text-white"
                : "text-neutral-400 hover:text-white hover:bg-neutral-800"
              }
            `}
          >
            <LinkIcon className="w-5 h-5 shrink-0" />
            <span>{link.name}</span>
          </a>
        );
      })}
    </div>
  );
}
