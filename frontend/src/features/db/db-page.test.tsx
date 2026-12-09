import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { Effect } from "effect";
import { describe, expect, it } from "vitest";
import {
    NativeOperationError,
    type OperationInput,
    type OperationRunner,
} from "@/shared/bridge/types";
import { createOperationRunner } from "@/test/operation-runner";
import { DatabasePage } from "./db-page";

describe("DatabasePage", () => {
    it("executes the edited SQL and renders the returned rows", async () => {
        const statements: OperationInput<"databaseQuery">[] = [];
        const run = createOperationRunner({
            databaseHistory: () => ({
                history: [],
                selectedFileName: "",
                connected: true,
                connectedType: "sqlite",
            }),
            databaseQuery: (input) => {
                statements.push(input);
                return {
                    columns: ["answer"],
                    rows: [["42"]],
                    truncated: false,
                    affectedRows: 0,
                };
            },
        });

        render(<DatabasePage locale="en" run={run} active />);
        const sql = screen.getByRole("tabpanel").querySelector("textarea")!;
        fireEvent.change(sql, { target: { value: "SELECT 42 AS answer" } });
        await waitFor(() =>
            expect(screen.getByRole("button", { name: "Execute" }).hasAttribute("disabled")).toBe(
                false,
            ),
        );
        fireEvent.click(screen.getByRole("button", { name: "Execute" }));

        expect(await screen.findByText("42")).toBeTruthy();
        expect(statements).toEqual([{ sql: "SELECT 42 AS answer" }]);
    });

    it("quotes table names with the active MySQL driver's identifier quote", async () => {
        const run = createOperationRunner({
            databaseHistory: () => ({
                history: [],
                selectedFileName: "",
                connected: true,
                connectedType: "mysql",
            }),
            databaseTables: () => ({ tables: ["user`profiles"] }),
        });

        render(<DatabasePage locale="en" run={run} active />);
        fireEvent.click(screen.getByRole("button", { name: "Refresh" }));
        fireEvent.click(await screen.findByRole("button", { name: "user`profiles" }));

        expect(
            (screen.getByRole("tabpanel").querySelector("textarea") as HTMLTextAreaElement).value,
        ).toBe("SELECT * FROM `user``profiles` LIMIT 1000;");
    });

    it("asks for a saved MySQL connection password before connecting", async () => {
        const connections: OperationInput<"databaseConnect">[] = [];
        const run = createOperationRunner({
            databaseHistory: () => ({
                history: [
                    {
                        index: 0,
                        type: "mysql",
                        host: "db.example.test",
                        database: "app",
                        username: "dev",
                        displayName: "Development database",
                    },
                ],
                selectedFileName: "",
                connected: false,
                connectedType: "",
            }),
            databaseConnect: (input) => {
                connections.push(input);
                return {
                    connected: true,
                    displayName: "Development database",
                    tables: [],
                };
            },
        });

        render(<DatabasePage locale="en" run={run} active />);
        fireEvent.click(screen.getByRole("button", { name: "Connection settings" }));
        fireEvent.click(screen.getAllByRole("button", { name: "Connect" })[0]);
        fireEvent.change(await screen.findByLabelText("Password"), {
            target: { value: "secret" },
        });
        const passwordForm = screen.getByRole("group", { name: "Saved connection password" });
        fireEvent.click(within(passwordForm).getByRole("button", { name: "Connect" }));

        await waitFor(() => expect(connections).toEqual([{ historyIndex: 0, password: "secret" }]));
    });

    it("uses the selected SQLite file after editing a MySQL database name", async () => {
        const connections: OperationInput<"databaseConnect">[] = [];
        const run = createOperationRunner({
            databaseHistory: () => ({
                history: [],
                selectedFileName: "",
                connected: true,
                connectedType: "mysql",
            }),
            databaseSelectFile: () => ({ selected: true, fileName: "chosen.sqlite" }),
            databaseConnect: (input) => {
                connections.push(input);
                return { connected: true, displayName: "chosen.sqlite", tables: [] };
            },
        });

        render(<DatabasePage locale="en" run={run} active />);
        fireEvent.click(screen.getByRole("button", { name: "Connection settings" }));
        fireEvent.change(await screen.findByLabelText("Database"), {
            target: { value: "server_db" },
        });
        fireEvent.click(screen.getByRole("combobox", { name: "Database type" }));
        const sqlite = await screen.findByRole("option", { name: "SQLite" });
        fireEvent.pointerDown(sqlite, { pointerType: "mouse" });
        fireEvent.click(sqlite, { detail: 1 });
        fireEvent.click(await screen.findByRole("button", { name: "Choose SQLite file" }));
        await screen.findByText("chosen.sqlite");
        fireEvent.click(screen.getByRole("button", { name: "Connect" }));

        await waitFor(() => expect(connections).toEqual([{ type: "sqlite", locale: "en" }]));
    });

    it.each([false, true])(
        "shows folder errors with automatic connection %s",
        async (automatic) => {
            const runner = createOperationRunner({
                databaseHistory: () => ({
                    history: [],
                    selectedFileName: automatic ? "dropped.sqlite" : "",
                    connected: false,
                    connectedType: "",
                }),
                databaseSelectFile: () => ({ selected: true, fileName: "chosen.sqlite" }),
            });
            const reason = "Select the folder containing the SQLite database.";
            const run: OperationRunner = (operation, input) =>
                operation === "databaseConnect"
                    ? Effect.fail(new NativeOperationError(reason, "SQLITE_FOLDER_MISMATCH"))
                    : runner(operation, input);

            render(
                <DatabasePage
                    locale={automatic ? "ja" : "en"}
                    run={run}
                    active
                    databaseNavigationVersion={1}
                />,
            );
            if (!automatic) {
                fireEvent.click(screen.getByRole("button", { name: "Connection settings" }));
                fireEvent.click(screen.getByRole("button", { name: "Choose SQLite file" }));
                await screen.findByText("chosen.sqlite");
                fireEvent.click(screen.getByRole("button", { name: "Connect" }));
            }
            const feedback = automatic ? screen : within(screen.getByRole("dialog"));
            const expected = automatic
                ? "SQLiteデータベース本体が入っているフォルダを選択してください。"
                : reason;
            expect(await feedback.findByText(expected)).toBeTruthy();
        },
    );

    it.each([false, true])(
        "warns about folder access without disconnecting with automatic connection %s",
        async (automatic) => {
            const run = createOperationRunner({
                databaseHistory: () => ({
                    history: [],
                    selectedFileName: automatic ? "chosen.sqlite" : "",
                    connected: false,
                    connectedType: "",
                }),
                databaseSelectFile: () => ({ selected: true, fileName: "chosen.sqlite" }),
                databaseConnect: () => ({
                    connected: true,
                    displayName: "SQLite: chosen.sqlite",
                    tables: [],
                    sqliteFolderAccessNeedsRenewal: true,
                }),
            });

            const locale = automatic ? "ja" : "en";
            render(<DatabasePage locale={locale} run={run} active databaseNavigationVersion={1} />);
            if (!automatic) {
                fireEvent.click(screen.getByRole("button", { name: "Connection settings" }));
                fireEvent.click(screen.getByRole("button", { name: "Choose SQLite file" }));
                await screen.findByText("chosen.sqlite");
                fireEvent.click(screen.getByRole("button", { name: "Connect" }));
            }

            const warning = automatic
                ? "SQLiteフォルダへのアクセス権限を保存できませんでした"
                : "SQLite folder access could not be saved";
            expect(await screen.findByText(warning)).toBeTruthy();
            expect(screen.getByText("SQLite: chosen.sqlite")).toBeTruthy();
            const execute = screen.getByRole("button", { name: automatic ? "実行" : "Execute" });
            expect(execute.hasAttribute("disabled")).toBe(false);
        },
    );
});
