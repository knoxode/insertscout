import type { PgTable, AnyPgColumn } from "drizzle-orm/pg-core";
export declare function safeDBDelete(table: PgTable, idColumn: AnyPgColumn, deletedAtColumn: AnyPgColumn, id: string): Promise<boolean>;
