"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { Bars3Icon, XMarkIcon } from "@heroicons/react/24/outline";

import UserNavLinks from "@/ui/nav-bar/user";
import AdminNavLinks from "@/ui/nav-bar/admin";
import LogOut from "@/ui/user/projects/logout";
import BrandHeader from "@/ui/brand/BrandHeader";

const FOCUSABLE_SELECTOR = [
  "a[href]",
  "button:not([disabled])",
  "input:not([disabled])",
  "select:not([disabled])",
  "textarea:not([disabled])",
  '[tabindex]:not([tabindex="-1"])',
].join(",");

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
  // Pull in admin sidebar if needed
  const LinksComponent = userType === "user" ? UserNavLinks : AdminNavLinks;
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  const panelRef = useRef<HTMLDivElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);

  const close = useCallback(() => setOpen(false), []);

  // Navigating from the drawer should dismiss it.
  // biome-ignore lint/correctness/useExhaustiveDependencies: close on every route change
  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  // Escape closes, focus stays inside the drawer, and the page behind it
  // does not scroll while it is open.
  useEffect(() => {
    if (!open) return;

    const previouslyFocused = document.activeElement as HTMLElement | null;
    const { overflow } = document.body.style;
    document.body.style.overflow = "hidden";
    closeButtonRef.current?.focus();

    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        event.preventDefault();
        setOpen(false);
        return;
      }

      if (event.key !== "Tab") return;

      const focusable = panelRef.current?.querySelectorAll<HTMLElement>(
        FOCUSABLE_SELECTOR,
      );

      if (!focusable || focusable.length === 0) return;

      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      const active = document.activeElement;

      if (!first || !last) return;

      if (event.shiftKey && active === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && active === last) {
        event.preventDefault();
        first.focus();
      }
    }

    document.addEventListener("keydown", onKeyDown);

    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = overflow;
      previouslyFocused?.focus?.();
    };
  }, [open]);

  const sidebarContent = (
    <>
      <div className="shrink-0 border-b border-neutral-800 text-white px-2 py-4">
        <BrandHeader size="compact" />
      </div>
      <div className="min-h-0 flex-auto overflow-y-auto overscroll-contain">
        <LinksComponent canReviewOnboarding={canReviewOnboarding} />
      </div>
      <div className="shrink-0">
        <LogOut user={user} />
      </div>
    </>
  );

  return (
    <>
      {/* Mobile top bar */}
      <header className="flex w-full items-center justify-between gap-3 border-b border-neutral-800 bg-neutral-900/80 px-4 py-3 backdrop-blur-sm md:hidden">
        <div className="flex items-center gap-3 text-white">
          <BrandHeader size="compact" />
        </div>

        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label="Open navigation"
          aria-expanded={open}
          aria-controls="shell-sidebar"
          className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-neutral-800 text-neutral-300 transition-colors hover:bg-neutral-800/60 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
        >
          <Bars3Icon className="h-6 w-6" />
        </button>
      </header>

      {/* Desktop sidebar */}
      <div
        className="hidden w-72 shrink-0 flex-col sticky top-0 h-dvh bg-neutral-900/80 border-r border-neutral-800 backdrop-blur-sm font-sans md:flex"
      >
        {sidebarContent}
      </div>

      {/* Mobile drawer */}
      {open &&
        createPortal(
          <div className="fixed inset-0 z-[60] md:hidden">
            <button
              type="button"
              aria-label="Close navigation"
              onClick={close}
              className="absolute inset-0 h-full w-full cursor-default bg-black/60 backdrop-blur-sm"
            />

            <div
              ref={panelRef}
              id="shell-sidebar"
              role="dialog"
              aria-modal="true"
              aria-label="Main navigation"
              className="relative flex h-full w-[min(18rem,85vw)] flex-col bg-neutral-900 shadow-2xl border-r border-neutral-800"
            >
              <div className="flex items-center justify-between gap-3 border-b border-neutral-800 px-4 py-4 text-white">
                <div className="flex min-w-0 items-center gap-2">
                  <span className="relative h-8 w-8 shrink-0">
                    <Image
                      src="/logo.svg"
                      alt=""
                      fill
                      className="object-contain"
                    />
                  </span>
                  <span className="truncate text-xl font-semibold tracking-tight">
                    InsertScout
                  </span>
                </div>

                <button
                  ref={closeButtonRef}
                  type="button"
                  onClick={close}
                  aria-label="Close navigation"
                  className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-neutral-400 transition-colors hover:bg-neutral-800/70 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
                >
                  <XMarkIcon className="h-6 w-6" />
                </button>
              </div>

              <div className="min-h-0 flex-auto overflow-y-auto overscroll-contain">
                <LinksComponent canReviewOnboarding={canReviewOnboarding} />
              </div>
              <div className="shrink-0">
                <LogOut user={user} />
              </div>
            </div>
          </div>,
          document.body,
        )}
    </>
  );
}
