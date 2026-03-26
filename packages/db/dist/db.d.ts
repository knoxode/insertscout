import { type NodePgDatabase } from "drizzle-orm/node-postgres";
import * as schema from "./schema";
import * as relations from "./relations";
type AppSchema = typeof schema & typeof relations;
export type Db = NodePgDatabase<AppSchema>;
export declare const db: Db;
export {};
