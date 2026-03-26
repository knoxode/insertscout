import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import * as schema from "./schema";
import * as relations from "./relations";
let dbInstance;
function createDb() {
    // build-time escape hatch
    if (process.env.SKIP_DB_INIT === "1") {
        throw new Error("DB init skipped");
    }
    const connectionString = process.env.DATABASE_URL;
    if (!connectionString) {
        throw new Error("DATABASE_URL is not defined");
    }
    const pool = new Pool({ connectionString });
    return drizzle(pool, {
        schema: {
            ...schema,
            ...relations,
        },
    });
}
export const db = new Proxy({}, {
    get(_target, prop, receiver) {
        if (!dbInstance) {
            dbInstance = createDb();
        }
        const value = Reflect.get(dbInstance, prop, receiver);
        return typeof value === "function" ? value.bind(dbInstance) : value;
    },
});
