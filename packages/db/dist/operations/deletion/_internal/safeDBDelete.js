import { db } from "../../../db";
import { and, eq, isNull } from "drizzle-orm";
export async function safeDBDelete(table, idColumn, deletedAtColumn, id) {
    const result = await db
        .update(table)
        .set({
        [deletedAtColumn.name]: new Date(),
    })
        .where(and(eq(idColumn, id), isNull(deletedAtColumn)))
        .returning({ id: idColumn });
    return result.length > 0;
}
