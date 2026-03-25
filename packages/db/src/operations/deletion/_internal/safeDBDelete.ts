import { db } from "../../../db";
import { and, eq, isNull } from "drizzle-orm";
import type { PgTable, AnyPgColumn } from "drizzle-orm/pg-core";

export async function safeDBDelete(
  table: PgTable,
  idColumn: AnyPgColumn,
  deletedAtColumn: AnyPgColumn,
  id: string
): Promise<boolean> {
  const result = await db
    .update(table)
    .set({
      [deletedAtColumn.name]: new Date(),
    } as any)
    .where(
      and(
        eq(idColumn, id),
        isNull(deletedAtColumn)
      )
    )
    .returning({ id: idColumn });

  return result.length > 0;
}
