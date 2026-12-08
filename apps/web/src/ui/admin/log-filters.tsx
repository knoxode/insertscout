"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { DropdownMenu } from "radix-ui";
import { ChevronDownIcon, CheckIcon } from "@heroicons/react/24/outline";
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

function toLocalInput(ms?: number): string {
  if (!ms) return "";
  const date = new Date(ms);
  const pad = (value: number) => String(value).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

function fromLocalInput(value: string): number | undefined {
  const ms = Date.parse(value);
  return Number.isFinite(ms) ? ms : undefined;
}

/**
 * Checkbox dropdown for repeatable filters. The menu stays open while you
 * tick values, so a combination is one action rather than N navigations.
 */
function MultiSelect({
  label,
  allLabel,
  options,
  selected,
  labelFor,
  onChange,
}: {
  label: string;
  allLabel: string;
  options: readonly string[];
  selected: string[];
  labelFor: (value: string) => string;
  onChange: (next: string[]) => void;
}) {
  // The parent already re-renders from the URL; keep a local copy so ticks
  // register immediately even while the navigation is in flight. Re-sync when
  // the URL's selection changes (render-time adjustment, no effect needed).
  const selectedKey = selected.join(",");
  const [draft, setDraft] = useState(selected);
  const [syncedKey, setSyncedKey] = useState(selectedKey);

  if (syncedKey !== selectedKey) {
    setSyncedKey(selectedKey);
    setDraft(selected);
  }

  function toggle(value: string) {
    setDraft((current) =>
      current.includes(value)
        ? current.filter((item) => item !== value)
        : [...current, value],
    );
  }

  // Apply once the menu closes so ticking several values is a single
  // navigation and the menu stays open while combining.
  function commit() {
    if (draft.join(",") !== selectedKey) onChange(draft);
  }

  const allSelected = draft.length === 0;

  return (
    <DropdownMenu.Root
      onOpenChange={(open) => {
        if (!open) commit();
      }}
    >
      <DropdownMenu.Trigger asChild>
        <button
          type="button"
          aria-label={`${label} filter`}
          className={cn(
            fieldClass,
            "inline-flex min-w-40 items-center justify-between gap-2 text-left",
          )}
        >
          <span className="truncate">
            {allSelected
              ? allLabel
              : draft.length === 1
                ? labelFor(draft[0] ?? "")
                : `${draft.length} selected`}
          </span>
          <ChevronDownIcon className="h-4 w-4 shrink-0 text-neutral-500" />
        </button>
      </DropdownMenu.Trigger>

      <DropdownMenu.Portal>
        <DropdownMenu.Content
          align="start"
          sideOffset={6}
          className="z-[80] min-w-52 rounded-lg border border-neutral-700 bg-neutral-950 p-1 shadow-2xl"
        >
          <DropdownMenu.CheckboxItem
            checked={allSelected}
            onSelect={(event) => event.preventDefault()}
            onCheckedChange={() => setDraft([])}
            className="flex cursor-pointer items-center justify-between rounded px-2 py-1.5 text-sm text-neutral-200 outline-none data-[highlighted]:bg-neutral-800"
          >
            {allLabel}
            <DropdownMenu.ItemIndicator>
              <CheckIcon className="h-4 w-4" />
            </DropdownMenu.ItemIndicator>
          </DropdownMenu.CheckboxItem>

          <DropdownMenu.Separator className="my-1 h-px bg-neutral-800" />

          {options.map((value) => (
            <DropdownMenu.CheckboxItem
              key={value}
              checked={draft.includes(value)}
              onSelect={(event) => event.preventDefault()}
              onCheckedChange={() => toggle(value)}
              className="flex cursor-pointer items-center justify-between gap-4 rounded px-2 py-1.5 text-sm text-neutral-200 outline-none data-[highlighted]:bg-neutral-800"
            >
              {labelFor(value)}
              <DropdownMenu.ItemIndicator>
                <CheckIcon className="h-4 w-4" />
              </DropdownMenu.ItemIndicator>
            </DropdownMenu.CheckboxItem>
          ))}
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  );
}

export function LogFilters({ query }: { query: LogQuery }) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [isPending, startTransition] = useTransition();

  const isCustomRange = query.from != null && query.to != null;
  const [range, setRange] = useState(isCustomRange ? "custom" : query.range);
  const [showCustom, setShowCustom] = useState(isCustomRange);
  const [fromInput, setFromInput] = useState(toLocalInput(query.from));
  const [toInput, setToInput] = useState(toLocalInput(query.to));
  const [text, setText] = useState(query.text);
  const debounce = useRef<ReturnType<typeof setTimeout> | null>(null);
  const searchRef = useRef<HTMLInputElement>(null);

  // Keep the range and search controls in sync with the server-rendered query
  // without overwriting a choice while its navigation is still in flight.
  useEffect(() => {
    if (!isPending) {
      setRange(query.from != null && query.to != null ? "custom" : query.range);
    }
  }, [query.range, query.from, query.to, isPending]);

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

    if (value.trim()) next.set(key, value);
    else next.delete(key);

    navigate(next);
  }

  function setList(key: string, values: string[]) {
    const next = new URLSearchParams(searchParams.toString());
    next.delete(key);
    for (const value of values) next.append(key, value);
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
      <div className="flex flex-col gap-1 text-xs text-neutral-400">
        Service
        <MultiSelect
          label="Service"
          allLabel="All services"
          options={LOG_SERVICES}
          selected={query.services}
          labelFor={(value) => LOG_SERVICE_LABEL[value] ?? value}
          onChange={(next) => setList("service", next)}
        />
      </div>

      <div className="flex flex-col gap-1 text-xs text-neutral-400">
        Level
        <MultiSelect
          label="Level"
          allLabel="All levels"
          options={LOG_LEVELS}
          selected={query.levels}
          labelFor={(value) => value}
          onChange={(next) => setList("level", next)}
        />
      </div>

      <label className="flex flex-col gap-1 text-xs text-neutral-400">
        Range
        <select
          name="range"
          value={range}
          onChange={(event) => {
            const value = event.target.value;
            setRange(value);

            if (value === "custom") {
              setShowCustom(true);
              return;
            }

            setShowCustom(false);
            const next = new URLSearchParams(searchParams.toString());
            next.delete("from");
            next.delete("to");
            next.set("range", value);
            navigate(next);
          }}
          className={fieldClass}
        >
          {LOG_RANGES.map((value) => (
            <option key={value} value={value}>
              Last {value}
            </option>
          ))}
          <option value="custom">Custom…</option>
        </select>
      </label>

      {showCustom ? (
        <div className="flex w-full flex-wrap items-end gap-2 border-t border-neutral-800 pt-3">
          <label className="flex flex-col gap-1 text-xs text-neutral-400">
            From
            <input
              type="datetime-local"
              value={fromInput}
              onChange={(event) => setFromInput(event.target.value)}
              className={fieldClass}
            />
          </label>

          <label className="flex flex-col gap-1 text-xs text-neutral-400">
            To
            <input
              type="datetime-local"
              value={toInput}
              onChange={(event) => setToInput(event.target.value)}
              className={fieldClass}
            />
          </label>

          <button
            type="button"
            onClick={() => {
              const from = fromLocalInput(fromInput);
              const to = fromLocalInput(toInput);

              if (from == null || to == null || from >= to) return;

              const next = new URLSearchParams(searchParams.toString());
              next.delete("range");
              next.set("from", String(from));
              next.set("to", String(to));
              navigate(next);
            }}
            className="rounded-md border border-neutral-600 px-3 py-2 text-sm text-neutral-200 hover:border-neutral-400 hover:text-white"
          >
            Apply range
          </button>

          <button
            type="button"
            onClick={() => {
              setShowCustom(false);
              setRange(query.range);
              const next = new URLSearchParams(searchParams.toString());
              next.delete("from");
              next.delete("to");
              navigate(next);
            }}
            className="rounded-md px-3 py-2 text-sm text-neutral-400 hover:text-white"
          >
            Clear
          </button>
        </div>
      ) : null}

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
