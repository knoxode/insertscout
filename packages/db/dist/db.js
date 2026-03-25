import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import * as schema from "./schema";
import * as relations from "./relations";
const connectionString = process.env.DATABASE_URL;
if (!connectionString) {
    throw new Error("DATABASE_URL is not defined");
}
const pool = new Pool({
    connectionString: process.env.DATABASE_URL,
});
export const db = drizzle(pool, {
    schema: {
        ...schema,
        ...relations
    }
});
