// @vitest-environment node
/// <reference types="node" />

import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import initSqlJs from "sql.js";
import { querySQLite, sqliteTables } from "./sqlite-queries";

const require = createRequire(import.meta.url);
const engine = initSqlJs({
    wasmBinary: new Uint8Array(readFileSync(require.resolve("sql.js/dist/sql-wasm.wasm"))).buffer,
});
const fixture = resolve(process.cwd(), "../tests/fixtures/petal_sample.db");

describe("browser SQLite queries", () => {
    it("keeps integer precision and applies updates only to the in-memory copy", async () => {
        const sqlite = await engine;
        const source = readFileSync(fixture);
        const database = new sqlite.Database(new Uint8Array(source));
        try {
            expect(sqliteTables(database).length).toBeGreaterThan(0);
            const result = querySQLite(
                database,
                "SELECT 9223372036854775807 AS value, NULL AS optional",
            );
            expect(result.rows).toEqual([["9223372036854775807", null]]);
            expect(result.changed).toBe(false);
            expect(querySQLite(database, "CREATE TABLE browser_test(value TEXT)").changed).toBe(
                true,
            );
            expect(
                querySQLite(database, "INSERT INTO browser_test VALUES ('Petal')").affectedRows,
            ).toBe(1);

            const exported = new sqlite.Database(database.export());
            try {
                expect(querySQLite(exported, "SELECT value FROM browser_test").rows).toEqual([
                    ["Petal"],
                ]);
                expect(readFileSync(fixture)).toEqual(source);
            } finally {
                exported.close();
            }
        } finally {
            database.close();
        }
    });

    it("caps query results and can reuse the connection after truncation", async () => {
        const sqlite = await engine;
        const database = new sqlite.Database();
        try {
            const result = querySQLite(
                database,
                "WITH RECURSIVE n(x) AS (VALUES(1) UNION ALL SELECT x+1 FROM n WHERE x<1200) SELECT x FROM n",
            );
            expect(result.rows).toHaveLength(1000);
            expect(result.truncated).toBe(true);
            expect(querySQLite(database, "SELECT 1").rows).toEqual([["1"]]);
        } finally {
            database.close();
        }
    });
});
