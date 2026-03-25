import type { InferSelectModel } from "drizzle-orm";
import { user } from "@insertscout/db/schema";
type DbUser = InferSelectModel<typeof user>;
export declare function getCurrentUserDB(userId: string): Promise<DbUser>;
export {};
