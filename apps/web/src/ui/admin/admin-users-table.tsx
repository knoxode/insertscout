"use client";

import type { ColumnDef } from "@tanstack/react-table";
import { DataTable } from "@/components/ui/DataTable";
import { Badge } from "@/components/ui/badge";
import { formatDateTime } from "@/lib/timeHelpers/time-helpers";
import type { AdminUserRow } from "@insertscout/db/queries/admin";

const columns: ColumnDef<AdminUserRow>[] = [
  {
    accessorKey: "name",
    header: "Name",
    cell: ({ row }) => (
      <span className="font-medium text-neutral-100">{row.original.name}</span>
    ),
  },
  {
    accessorKey: "email",
    header: "Email",
    cell: ({ row }) => (
      <span className="text-neutral-300">{row.original.email}</span>
    ),
  },
  {
    id: "roles",
    header: "Roles",
    cell: ({ row }) => {
      const roles = row.original.roles?.length
        ? row.original.roles
        : [row.original.role];

      return (
        <div className="flex flex-wrap gap-1">
          {roles.map((role) => (
            <Badge
              key={role}
              variant={
                role === "admin"
                  ? "default"
                  : role === "developer"
                    ? "secondary"
                    : "outline"
              }
            >
              {role}
            </Badge>
          ))}
        </div>
      );
    },
  },
  {
    accessorKey: "projectCount",
    header: "Projects",
  },
  {
    accessorKey: "jobCount",
    header: "Jobs",
  },
  {
    accessorKey: "createdAt",
    header: "Joined",
    cell: ({ row }) => (
      <span className="text-sm text-neutral-400">
        {formatDateTime(row.original.createdAt)}
      </span>
    ),
  },
];

type Props = {
  users: AdminUserRow[];
  totalCount: number;
};

export function AdminUsersTable({ users, totalCount }: Props) {
  return (
    <DataTable
      title="Users"
      subtitle={`${totalCount} registered user(s)`}
      columns={columns}
      data={users}
      emptyState={
        <p className="py-12 text-center text-sm text-neutral-400">
          No users found.
        </p>
      }
    />
  );
}
