import initSqlJs, { type Database } from "sql.js";
import binaryUrl from "sql.js/dist/sql-wasm-browser.wasm?url";
import { NativeOperationError } from "@/shared/bridge/types";
import { querySQLite, sqliteTables } from "./sqlite-queries";

type Query =
    | { action: "connect"; bytes: ArrayBuffer }
    | { action: "disconnect" | "tables" | "export" }
    | { action: "query"; sql: string };
let instance: Promise<Awaited<ReturnType<typeof initSqlJs>>> | undefined;
let database: Database | undefined;
const post = self.postMessage.bind(self);

async function run(request: Query) {
    if (request.action === "connect") {
        instance ??= initSqlJs({ locateFile: () => binaryUrl });
        const engine = await instance;
        const next = new engine.Database(new Uint8Array(request.bytes));
        try {
            next.run("PRAGMA trusted_schema = OFF;");
            const tables = sqliteTables(next);
            database?.close();
            database = next;
            return { tables };
        } catch (error) {
            next.close();
            throw error;
        }
    }
    if (request.action === "disconnect") {
        database?.close();
        database = undefined;
        return undefined;
    }
    if (!database) throw new NativeOperationError("Open a SQLite database first.", "NOT_CONNECTED");
    if (request.action === "tables") return { tables: sqliteTables(database) };
    if (request.action === "query") return querySQLite(database, request.sql);
    // Export reopens the connection in sql.js. Preserve an open transaction and its changes.
    try {
        database.run("BEGIN");
    } catch {
        throw new NativeOperationError(
            "Commit or roll back the open transaction before exporting.",
            "INVALID_INPUT",
        );
    }
    database.run("ROLLBACK");
    const bytes = database.export();
    database.run("PRAGMA trusted_schema = OFF;");
    return bytes;
}

self.addEventListener("message", async ({ data }: MessageEvent<{ id: string; query: Query }>) => {
    try {
        const result = await run(data.query);
        post(
            { id: data.id, result },
            result instanceof Uint8Array ? { transfer: [result.buffer] } : {},
        );
    } catch (error) {
        post({
            id: data.id,
            error: {
                code: error instanceof NativeOperationError ? error.code : "INVALID_INPUT",
                message: error instanceof Error ? error.message : String(error),
            },
        });
    }
});
