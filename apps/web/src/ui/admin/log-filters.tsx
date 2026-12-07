"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { panelClass } from "@/components/ui/panel";
import { cn } from "@/lib/utils";
import {
  LOG_LEVELS,
  LOG_RANGES,
  LOG_SERVICE_LABEL,
  LOG_SERVICES,
  type LogQuery,
} from "@/lib/logs/types";

const fieldClass =
  "rounded-md border border-neutral-700 bg-neutral-900 px-3 py-2 text-sm text-neutral-100 outline-none focus:border-neutral-500";

const SEARCH_DEBOUNCE_MS = 350;

export function LogFilters({ query }: { query: LogQuery }) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [isPending, startTransition] = useTransition();

  const [service, setService] = useState(query.service);
  const [level, setLevel] = useState(query.level);
  const [range, setRange] = useState(query.range);
  const [text, setText] = useState(query.text);
  const debounce = useRef<ReturnType<typeof setTimeout> | null>(null);
  const searchRef = useRef<HTMLInputElement>(null);

  // Keep local controls in sync with the server-rendered query without
  // overwriting a choice while its navigation is still in flight.
  useEffect(() => {
    if (!isPending) setService(query.service);
  }, [query.service, isPending]);

  useEffect(() => {
    if (!isPending) setLevel(query.level);
  }, [query.level, isPending]);

  useEffect(() => {
    if (!isPending) setRange(query.range);
  }, [query.range, isPending]);

  useEffect(() => {
    if (!isPending && document.activeElement !== searchRef.current) {
      setText(query.text);
    }
  }, [query.text, isPending]);

  useEffect(() => {
    return () => {
      if (debounce.current) clearTimeout(debounce.current);
    };
  }, []);

  function navigate(next: URLSearchParams) {
    startTransition(() => {
      const qs = next.toString();
      router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
    });
  }

  function setParam(key: string, value: string) {
    const next = new URLSearchParams(searchParams.toString());

    if (key === "q") {
      if (value.trim()) next.set("q", value);
      else next.delete("q");
    } else {
      next.set(key, value);
    }

    navigate(next);
  }

  function onSearchChange(value: string) {
    setText(value);

    if (debounce.current) clearTimeout(debounce.current);
    debounce.current = setTimeout(
      () => setParam("q", value),
      SEARCH_DEBOUNCE_MS,
    );
  }

  function applySearchNow() {
    if (debounce.current) clearTimeout(debounce.current);
    setParam("q", text);
  }

  return (
    <form
      action="/admin/logs"
      method="get"
      className={cn(panelClass(), "flex flex-wrap items-end gap-3 p-4")}
    >
      <label className="flex flex-col gap-1 text-xs text-neutral-400">
        Service
        <select
          name="service"
          value={service}
          onChange={(event) => {
            setService(event.target.value);
            setParam("service", event.target.value);
          }}
          className={fieldClass}
        >
          {LOG_SERVICES.map((value) => (
            <option key={value} value={value}>
              {LOG_SERVICE_LABEL[value] ?? value}
            </option>
          ))}
        </select>
      </label>

      <label className="flex flex-col gap-1 text-xs text-neutral-400">
        Level
        <select
          name="level"
          value={level}
          onChange={(event) => {
            setLevel(event.target.value);
            setParam("level", event.target.value);
          }}
          className={fieldClass}
        >
          {LOG_LEVELS.map((value) => (
            <option key={value} value={value}>
              {value === "all" ? "All levels" : value}
            </option>
          ))}
        </select>
      </label>

      <label className="flex flex-col gap-1 text-xs text-neutral-400">
        Range
        <select
          name="range"
          value={range}
          onChange={(event) => {
            setRange(event.target.value);
            setParam("range", event.target.value);
          }}
          className={fieldClass}
        >
          {LOG_RANGES.map((value) => (
            <option key={value} value={value}>
              Last {value}
            </option>
          ))}
        </select>
      </label>

      <label className="flex min-w-[16rem] flex-1 flex-col gap-1 text-xs text-neutral-400">
        Search
        <input
          ref={searchRef}
          type="search"
          name="q"
          value={text}
          onChange={(event) => onSearchChange(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter") {
              event.preventDefault();
              applySearchNow();
            }
          }}
          placeholder="jobId, requestId, message…"
          className={fieldClass}
        />
      </label>

      {/* No-JS fallback: Enter or this button submits the GET form. */}
      <button type="submit" className="sr-only">
        Apply
      </button>

      <a
        href="/admin/logs"
        className="rounded-md border border-neutral-700 px-4 py-2 text-sm text-neutral-300 hover:border-neutral-500 hover:text-white"
      >
        Reset
      </a>

      <span
        aria-live="polite"
        className="min-w-[5rem] text-xs text-neutral-500"
      >
        {isPending ? "Updating…" : ""}
      </span>
    </form>
  );
}
