"use client";

import * as React from "react";
import type { ColumnDef } from "@tanstack/react-table";
import type { GenomeAssembly } from "@insertscout/db/types";
import type { GenomeAnnotationRow } from "@insertscout/db/queries/views";

import { DataTable } from "@/components/ui/DataTable";
import { genomeColumns } from "@/app/(protected)/(users)/references/genome/columns";
import { tdnaColumns } from "@/app/(protected)/(users)/references/tdna/columns";
import { annotationColumns } from "@/app/(protected)/(users)/references/annotations/columns";

type ReferenceKind = "genome" | "tdna" | "annotation";
type ReferenceRow = GenomeAssembly | GenomeAnnotationRow;

type Props<T extends ReferenceRow> = {
  kind: ReferenceKind;
  userId: string;
  title: string;
  data: T[];
};

/**
 * Client boundary for the reference tables. The columns need the viewer id to
 * decide whether the delete action is available, and that factory cannot be
 * called from a server component.
 */
export function ReferenceDataTable<T extends ReferenceRow>({
  kind,
  userId,
  title,
  data,
}: Props<T>) {
  const columns = React.useMemo<ColumnDef<T>[]>(() => {
    switch (kind) {
      case "genome":
        return genomeColumns(userId) as ColumnDef<T>[];
      case "tdna":
        return tdnaColumns(userId) as ColumnDef<T>[];
      case "annotation":
        return annotationColumns(userId) as ColumnDef<T>[];
    }
  }, [kind, userId]);

  return <DataTable title={title} columns={columns} data={data} />;
}
