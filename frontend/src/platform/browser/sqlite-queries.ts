import type { Database } from "sql.js";
import { NativeOperationError, type OperationOutput } from "@/shared/bridge/types";

const outputLimit = 4 * 1024 * 1024;
const rowLimit = 1000;
const cellLimit = 64 * 1024;

function displayCell(value: unknown): string | null {
    if (value === null) return null;
    if (value instanceof Uint8Array) {
        if (value.byteLength > cellLimit / 2) {
            throw new NativeOperationError(
                "A database value is too large to display.",
                "SIZE_LIMIT_EXCEEDED",
            );
        }
        return "0x" + Array.from(value, (byte) => byte.toString(16).padStart(2, "0")).join("");
    }
    const cell = String(value);
    if (cell.length > cellLimit) {
        throw new NativeOperationError(
            "A database value is too large to display.",
            "SIZE_LIMIT_EXCEEDED",
        );
    }
    return cell;
}

export function sqliteTables(database: Database) {
    const values = database.exec(
        "SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%' ORDER BY name",
    );
    return values[0]?.values.map(([name]) => String(name)) ?? [];
}

export function querySQLite(database: Database, sql: string): OperationOutput<"databaseQuery"> {
    const encoder = new TextEncoder();
    if (encoder.encode(sql).length > 1024 * 1024) {
        throw new NativeOperationError("SQL input is limited to 1 MiB.", "SIZE_LIMIT_EXCEEDED");
    }
    let columns: string[] = [];
    const rows: Array<Array<string | null>> = [];
    let bytes = 0;
    let truncated = false;
    const iterator = database.iterateStatements(sql);
    const before = Number(database.exec("SELECT total_changes()")[0].values[0][0]);
    const schemaBefore = database.exec("PRAGMA main.schema_version")[0].values[0][0];
    for (const statement of iterator) {
        const names = statement.getColumnNames();
        if (names.length) {
            columns = names;
            rows.length = 0;
            bytes = 0;
        }
        while (statement.step()) {
            if (rows.length >= rowLimit) {
                truncated = true;
                break;
            }
            // sql.js accepts the documented BigInt option, which its declaration omits.
            const get = statement.get as (params: null, options: { useBigInt: true }) => unknown[];
            const row = get.call(statement, null, { useBigInt: true }).map(displayCell);
            bytes += encoder.encode(JSON.stringify(row)).length;
            if (bytes > outputLimit) {
                truncated = true;
                break;
            }
            rows.push(row);
        }
        if (truncated) break;
    }
    const after = Number(database.exec("SELECT total_changes()")[0].values[0][0]);
    const schemaAfter = database.exec("PRAGMA main.schema_version")[0].values[0][0];
    return {
        columns,
        rows,
        truncated,
        affectedRows: after - before,
        changed: after !== before || schemaAfter !== schemaBefore,
    };
}
