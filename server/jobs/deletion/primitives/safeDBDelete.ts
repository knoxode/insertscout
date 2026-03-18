import { db } from "@/lib/db";
import { and, eq, isNull } from "drizzle-orm";
import type { PgTable, AnyPgColumn } from "drizzle-orm/pg-core";

export async function safeDBDelete(
  table: PgTable,
  idColumn: AnyPgColumn,
  deletedAtColumn: AnyPgColumn,
  id: string
): Promise<Boolean> {
  const result = await db
    .update(table)
    .set({ deletedAt: new Date() })
    .where(
      and(
        eq(idColumn, id),
        isNull(deletedAtColumn)
      )
    )
    .returning({ id: idColumn });

  return result.length > 0;
}
