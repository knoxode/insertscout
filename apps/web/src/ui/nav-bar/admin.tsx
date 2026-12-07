"use client";

import { usePathname } from "next/navigation";
import {
  Squares2X2Icon,
  CircleStackIcon,
  TagIcon,
  BeakerIcon,
  ChartBarIcon,
  InboxArrowDownIcon,
  HomeModernIcon,
  QueueListIcon,
  UsersIcon,
  BookOpenIcon,
  DocumentTextIcon,
} from "@heroicons/react/24/outline";

const sections = [
  {
    title: "Admin Tools",
    links: [
      { name: "Dashboard", href: "/admin/dashboard", icon: HomeModernIcon },
      { name: "Users", href: "/admin/users", icon: UsersIcon },
      { name: "Job Runs", href: "/admin/runs", icon: QueueListIcon },
      { name: "Logs", href: "/admin/logs", icon: DocumentTextIcon },
      {
        name: "Send Email Test",
        href: "/admin/send-email-test",
        icon: InboxArrowDownIcon,
      },
    ],
  },
  {
    title: "User-facing UI",
    links: [
      { name: "Dashboard", href: "/overview", icon: Squares2X2Icon },
      { name: "Visualisation", href: "/visualise", icon: ChartBarIcon },
    ],
  },
  {
    title: "Reference Library",
    links: [
      { name: "Genomes", href: "/references/genome", icon: CircleStackIcon },
      { name: "Annotations", href: "/references/annotations", icon: TagIcon },
      { name: "T-DNA Constructs", href: "/references/tdna", icon: BeakerIcon },
    ],
  },
];

export default function NavLinks({
  canReviewOnboarding = false,
}: {
  canReviewOnboarding?: boolean;
}) {
  const pathname = usePathname();

  return (
    <nav className="flex flex-col gap-8 px-6 py-8 w-72">
      {canReviewOnboarding ? (
        <div className="flex flex-col gap-3">
          <h2 className="text-sm font-semibold tracking-widest uppercase text-neutral-500 px-2">
            Developer
          </h2>
          <a
            href="/onboarding?review=1"
            className="group relative flex items-center gap-4 px-4 py-3 rounded-xl text-base font-medium transition-all duration-200 text-neutral-400 hover:text-white hover:bg-neutral-800/60"
          >
            <BookOpenIcon className="w-6 h-6 shrink-0 text-neutral-500 group-hover:text-neutral-300 group-hover:scale-110 transition-transform duration-200" />
            <span>View onboarding</span>
          </a>
        </div>
      ) : null}

      {sections.map((section) => (
        <div key={section.title} className="flex flex-col gap-3">
          <h2 className="text-sm font-semibold tracking-widest uppercase text-neutral-500 px-2">
            {section.title}
          </h2>

          <div className="flex flex-col gap-2">
            {section.links.map((link) => {
              const LinkIcon = link.icon;
              const isActive = pathname.startsWith(link.href);

              return (
                <a
                  key={link.name}
                  href={link.href}
                  className={`
                    group relative flex items-center gap-4 px-4 py-3 rounded-xl
                    text-base font-medium transition-all duration-200
                    ${
                      isActive
                        ? "bg-neutral-800/80 text-white shadow-inner"
                        : "text-neutral-400 hover:text-white hover:bg-neutral-800/60"
                    }
                  `}
                >
                  {isActive && (
                    <span className="absolute left-0 top-0 h-full w-1.5 bg-chart-3 rounded-r-md" />
                  )}

                  <LinkIcon
                    className={`
                      w-6 h-6 shrink-0 transition-transform duration-200
                      ${
                        isActive
                          ? "text-chart-3"
                          : "text-neutral-500 group-hover:text-neutral-300"
                      }
                      group-hover:scale-110
                    `}
                  />

                  <span>{link.name}</span>
                </a>
              );
            })}
          </div>
        </div>
      ))}
    </nav>
  );
}
