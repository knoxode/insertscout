"use client";

import { useState } from "react";
import type { ColumnDef } from "@tanstack/react-table";
import { DataTable } from "@/components/ui/DataTable";
import Link from "next/link";
import { ConfirmDeleteButton } from "@/ui/user/delete-button";
import type { CompletedProjectDTO } from "@insertscout/core/project/getCompletedProjectAggregate";
import type { InsertionLocus as CollapsedBreakpoint } from "@insertscout/core/analysis/insertion";

type Props = {
  data: CompletedProjectDTO;
};

type Row = {
  jobId: string;
  sampleId: string;
  sampleName: string;
  insertionCount: number;
  insertions: CollapsedBreakpoint[];
  bamId: string;
  bamPath: string;
};

export default function CompletedSamplesSection({ data }: Props) {
  const [expandedRows, setExpandedRows] = useState<Record<string, boolean>>({});

  if (!data.jobs.length) {
    return <div>No completed samples.</div>;
  }

  const toggleRow = (jobId: string) => {
    setExpandedRows((prev) => ({
      ...prev,
      [jobId]: !prev[jobId],
    }));
  };

  const rows: Row[] = data.jobs.map((job) => ({
    jobId: job.jobId,
    sampleId: job.sample.id,
    sampleName:
      job.sample.originalFilename ?? job.sample.id,
    insertionCount: job.summary.insertionCount,
    insertions: job.summary.insertions
      .slice()
      .sort((a, b) => b.support - a.support),
    bamId: job.alignment.bam.id,
    bamPath: job.alignment.bam.path
  }));

  const columns: ColumnDef<Row>[] = [
    {
      accessorKey: "sampleName",
      header: "Sample",
    },
    {
      accessorKey: "insertionCount",
      header: "Count",
    },
    {
      id: "insertions",
      header: "Top Insertions",
      cell: ({ row }) => {
        const { insertions, jobId } = row.original;
        const isExpanded = expandedRows[jobId];

        if (!insertions.length) {
          return <span className="text-neutral-500">—</span>;
        }

        const visible = isExpanded
          ? insertions
          : insertions.slice(0, 3);

        return (
          <div className="flex flex-col gap-1 max-w-[320px]">
            {visible.map((ins, i) => (
              <div
                key={i}
                className={`text-xs ${i === 0 ? "font-medium" : ""}`}
              >
                {ins.chr}:{ins.position}{" "}
                <span
                  className="text-neutral-400"
                  title="Nanopore read support count"
                >
                  ({ins.support})
                </span>
                {ins.kind === "backbone" && (
                  <span
                    className="ml-1 text-amber-400"
                    title="Junction is outside the T-DNA borders (vector backbone), not a cassette insertion"
                  >
                    backbone
                  </span>
                )}
                {ins.confidence === "low" && (
                  <span
                    className="ml-1 text-neutral-500"
                    title="Single-read call; confirm before treating it as an insertion"
                  >
                    low-confidence
                  </span>
                )}
              </div>
            ))}

            {insertions.length > 3 && (
              <button
                onClick={() => toggleRow(jobId)}
                className="text-xs text-blue-400 hover:underline text-left"
              >
                {isExpanded
                  ? "Show less"
                  : `View all (${insertions.length})`}
              </button>
            )}
          </div>
        );
      },
    },
    {
      header: "Alignment",
      cell: ({ row }) => {
        const job = row.original;

        return (
          <div className="flex gap-3">
            {/* PRIMARY ACTION */}
            <Link
              href={`/visualise?sampleId=${job.sampleId}`}
              className="text-blue-500 hover:underline text-sm"
            >
              View
            </Link>

            {/* SECONDARY ACTION */}
            <a
              href={`/api/storage/${job.bamPath}`}
              className="text-neutral-400 hover:underline text-sm"
            >
              Download
            </a>
          </div>
        );
      },
    },
    {
      id: "actions",
      header: "",
      cell: ({ row }) => {
        const job = row.original;

        return (
          <div className="flex justify-end gap-2">
            <ConfirmDeleteButton
              title="Delete Sample?"
              description={
                <>
                  This will permanently delete{" "}
                  <span className="text-neutral-100 font-medium">
                    {job.sampleName}
                  </span>
                  . This action cannot be undone.
                </>
              }
              onConfirmAction={() =>
                fetch(`/api/samples/${job.sampleId}`, {
                  method: "DELETE",
                })
              }
              onSuccessAction={() => window.location.reload()}
            />
          </div>
        );
      },
    },
  ];

  return (
    <DataTable
      title="Completed Samples"
      columns={columns}
      data={rows}
    />
  );
}
