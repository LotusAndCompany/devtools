import { toolPage } from "@/shared/layout-classes";
import { useCallback, useEffect, useState } from "react";
import { Effect } from "effect";
import { FeedbackAlert } from "@/shared/components/feedback-alert";
import { Button } from "@/shared/components/ui/button";
import { forkUiEffect, runUiEffect } from "@/shared/effect";
import {
    NativeOperationError,
    type DatabaseConnectionInput,
    type DatabaseDriver,
    type OperationRunner,
} from "@/shared/bridge/types";
import { Heading, OutputMessage, text, useOperation } from "@/shared/tool-page";
import type { ToolPageProps } from "@/shared/types";
import { DatabaseConnectionDialog } from "./connection-dialog";
import { QueryWorkspace } from "./query-workspace";
import { TableBrowser } from "./table-browser";
import type { DatabaseHistoryEntry, DatabaseQueryTab } from "./types";

export type DatabasePageProps = ToolPageProps & {
    databaseNavigationVersion?: number;
};

export function DatabasePage({
    locale,
    run,
    active,
    databaseNavigationVersion,
}: DatabasePageProps) {
    const runWithLocalizedErrors = useCallback<OperationRunner>(
        (operation, payload) =>
            run(operation, payload).pipe(
                Effect.mapError((error) => {
                    if (!(error instanceof NativeOperationError)) return error;
                    const japanese = sqliteAccessErrors.get(error.code);
                    return japanese
                        ? new NativeOperationError(
                              text(locale, error.message, japanese),
                              error.code,
                          )
                        : error;
                }),
            ),
        [locale, run],
    );
    const { busy, error, execute, setError } = useOperation(runWithLocalizedErrors);
    const [type, setType] = useState<DatabaseDriver>("sqlite");
    const [connectedType, setConnectedType] = useState<DatabaseDriver>("sqlite");
    const [host, setHost] = useState("localhost");
    const [database, setDatabase] = useState("");
    const [username, setUsername] = useState("");
    const [password, setPassword] = useState("");
    const [history, setHistory] = useState<DatabaseHistoryEntry[]>([]);
    const [selectedFileName, setSelectedFileName] = useState("");
    const [connected, setConnected] = useState(false);
    const [folderAccessNeedsRenewal, setFolderAccessNeedsRenewal] = useState(false);
    const [displayName, setDisplayName] = useState("");
    const [tables, setTables] = useState<string[]>([]);
    const [connectionDialogOpen, setConnectionDialogOpen] = useState(false);
    const [queryTabs, setQueryTabs] = useState<DatabaseQueryTab[]>([
        {
            id: "query-1",
            title: "SQL",
            sql: "SELECT name FROM sqlite_master WHERE type = 'table' ORDER BY name;",
            columns: [],
            rows: [],
            truncated: false,
        },
    ]);
    const [activeQueryId, setActiveQueryId] = useState("query-1");
    const activeQuery = queryTabs.find((tab) => tab.id === activeQueryId) ?? queryTabs[0];
    const updateActiveQuery = (
        update: (query: (typeof queryTabs)[number]) => (typeof queryTabs)[number],
    ) =>
        setQueryTabs((current) =>
            current.map((query) => (query.id === activeQueryId ? update(query) : query)),
        );
    const addQueryTab = () => {
        const id = `query-${crypto.randomUUID()}`;
        setQueryTabs((current) => [
            ...current,
            {
                id,
                title: `SQL ${current.length + 1}`,
                sql: "",
                columns: [],
                rows: [],
                truncated: false,
            },
        ]);
        setActiveQueryId(id);
    };
    const closeQueryTab = (id: string) => {
        if (queryTabs.length < 2) return;
        const index = queryTabs.findIndex((query) => query.id === id);
        const next = queryTabs.filter((query) => query.id !== id);
        setQueryTabs(next);
        if (activeQueryId === id) setActiveQueryId(next[Math.max(0, index - 1)].id);
    };
    const refreshHistory = () =>
        run("databaseHistory", {}).pipe(
            Effect.tap((result) =>
                Effect.sync(() => {
                    setHistory(result.history);
                    setSelectedFileName(result.selectedFileName);
                    if (result.connected) {
                        setConnected(true);
                        if (result.connectedType) {
                            setType(result.connectedType);
                            setConnectedType(result.connectedType);
                        }
                    }
                }),
            ),
        );
    useEffect(() => {
        if (!active) return;
        let mounted = true;
        const initialize = Effect.gen(function* () {
            const result = yield* run("databaseHistory", {});
            if (!mounted) return;
            const selected = result.selectedFileName;
            yield* Effect.sync(() => {
                setHistory(result.history);
                setSelectedFileName(selected);
                if (result.connected) {
                    setConnected(true);
                    if (result.connectedType) {
                        setType(result.connectedType);
                        setConnectedType(result.connectedType);
                    }
                }
            });
            if (selected && !result.connected) {
                yield* Effect.sync(() => setType("sqlite"));
                const connectedResult = yield* execute("databaseConnect", {
                    type: "sqlite",
                    locale,
                });
                if (mounted && connectedResult) {
                    yield* Effect.sync(() => {
                        setConnected(true);
                        setConnectedType("sqlite");
                        setDisplayName(connectedResult.displayName || `SQLite: ${selected}`);
                        setTables(connectedResult.tables);
                        setFolderAccessNeedsRenewal(
                            connectedResult.sqliteFolderAccessNeedsRenewal === true,
                        );
                    });
                }
            }
        }).pipe(Effect.catch(() => Effect.void));
        const interrupt = forkUiEffect(initialize);
        return () => {
            mounted = false;
            interrupt();
        };
        // oxlint-disable-next-line react/exhaustive-effect-dependencies -- A new file drop refreshes the selection even when the tool is already active.
    }, [active, databaseNavigationVersion, execute, locale, run]);
    const selectFile = () =>
        execute("databaseSelectFile", {}).pipe(
            Effect.tap((result) =>
                Effect.sync(() => {
                    if (!result) return;
                    setSelectedFileName(result.fileName);
                    setType("sqlite");
                }),
            ),
        );
    const connect = (historyIndex?: number) =>
        Effect.gen(function* () {
            const connectionType =
                historyIndex === undefined
                    ? type
                    : (history.find((item) => item.index === historyIndex)?.type ?? type);
            const payload: DatabaseConnectionInput =
                historyIndex !== undefined
                    ? { historyIndex, password, ...(connectionType === "sqlite" ? { locale } : {}) }
                    : type === "sqlite"
                      ? { type, locale }
                      : { type, host, database, username, password };
            const result = yield* execute("databaseConnect", payload);
            if (!result) return;
            yield* Effect.sync(() => {
                setConnected(true);
                setType(connectionType);
                setConnectedType(connectionType);
                setDisplayName(
                    result.displayName ||
                        (connectionType === "sqlite"
                            ? `SQLite: ${selectedFileName}`
                            : `${database}@${host}`),
                );
                setTables(result.tables);
                setConnectionDialogOpen(false);
                setPassword("");
                setFolderAccessNeedsRenewal(result.sqliteFolderAccessNeedsRenewal === true);
            });
            yield* refreshHistory();
        });
    const query = () =>
        execute("databaseQuery", { sql: activeQuery.sql }).pipe(
            Effect.tap((result) =>
                Effect.sync(() => {
                    if (!result) return;
                    updateActiveQuery((current) => ({
                        ...current,
                        columns: result.columns,
                        rows: result.rows,
                        truncated: result.truncated,
                    }));
                }),
            ),
        );
    const loadTables = () =>
        execute("databaseTables", {}).pipe(
            Effect.tap((result) =>
                Effect.sync(() => {
                    if (result) setTables(result.tables);
                }),
            ),
        );
    const disconnect = () =>
        execute("databaseDisconnect", {}).pipe(
            Effect.tap(() =>
                Effect.sync(() => {
                    setConnected(false);
                    setFolderAccessNeedsRenewal(false);
                    setDisplayName("");
                    setTables([]);
                    setSelectedFileName("");
                }),
            ),
        );
    const feedback = <OutputMessage locale={locale} error={error} onDismiss={() => setError("")} />;
    return (
        <div className={toolPage}>
            <Heading title={text(locale, "Database", "データベース")} />
            <div className="flex items-center gap-(--space-8) min-h-[42px] mb-(--space-12) [&_.connection-name]:flex-1 [&_.connection-name]:overflow-hidden [&_.connection-name]:text-muted-foreground [&_.connection-name]:text-(length:--font-size-caption) [&_.connection-name]:text-ellipsis [&_.connection-name]:whitespace-nowrap">
                {connected && <span className="connection-name">{displayName}</span>}
                {connected && (
                    <Button
                        variant="ghost"
                        size="sm"
                        disabled={busy}
                        onClick={() => runUiEffect(disconnect())}
                    >
                        {text(locale, "Disconnect", "切断")}
                    </Button>
                )}
                <Button
                    variant="outline"
                    size="sm"
                    onClick={() => runUiEffect(loadTables())}
                    disabled={!connected || busy}
                >
                    {text(locale, "Refresh", "更新")}
                </Button>
                <Button
                    variant="outline"
                    size="sm"
                    onClick={() => {
                        setConnectionDialogOpen(true);
                        runUiEffect(refreshHistory());
                    }}
                >
                    {text(locale, "Connection settings", "接続設定")}
                </Button>
                <Button size="sm" onClick={addQueryTab}>
                    {text(locale, "New SQL", "SQLを追加")}
                </Button>
            </div>
            {folderAccessNeedsRenewal && (
                <FeedbackAlert
                    title={text(
                        locale,
                        "SQLite folder access could not be saved",
                        "SQLiteフォルダへのアクセス権限を保存できませんでした",
                    )}
                    description={text(
                        locale,
                        "You can keep using this connection. You may need to choose the folder again the next time you connect.",
                        "現在の接続はそのまま使えます。次回の接続時にフォルダを選び直す必要がある場合があります。",
                    )}
                    onDismiss={() => setFolderAccessNeedsRenewal(false)}
                    dismissLabel={text(locale, "Dismiss", "閉じる")}
                />
            )}
            <div className="min-h-0 grid grid-cols-[minmax(260px,_0.65fr)_minmax(0,_1.35fr)] gap-(--space-16) items-start [@media(max-width:900px)]:grid-cols-1">
                <TableBrowser
                    locale={locale}
                    tables={tables}
                    connected={connected}
                    onSelectTable={(table) =>
                        updateActiveQuery((current) => ({
                            ...current,
                            sql: `SELECT * FROM ${quoteIdentifier(table, connectedType)} LIMIT 1000;`,
                        }))
                    }
                />
                <QueryWorkspace
                    locale={locale}
                    tabs={queryTabs}
                    activeId={activeQueryId}
                    connected={connected}
                    busy={busy}
                    onActiveChange={setActiveQueryId}
                    onQueryChange={(id, sql) =>
                        setQueryTabs((current) =>
                            current.map((item) => (item.id === id ? { ...item, sql } : item)),
                        )
                    }
                    onClose={closeQueryTab}
                    onExecute={() => runUiEffect(query())}
                />
            </div>
            <DatabaseConnectionDialog
                locale={locale}
                open={connectionDialogOpen}
                history={history}
                busy={busy}
                connected={connected}
                type={type}
                host={host}
                database={database}
                username={username}
                password={password}
                selectedFileName={selectedFileName}
                feedback={feedback}
                onOpenChange={setConnectionDialogOpen}
                onTypeChange={setType}
                onHostChange={setHost}
                onDatabaseChange={setDatabase}
                onUsernameChange={setUsername}
                onPasswordChange={setPassword}
                onConnectSaved={(index) => runUiEffect(connect(index))}
                onConnect={() => runUiEffect(connect())}
                onSelectFile={() => runUiEffect(selectFile())}
                onDisconnect={() => runUiEffect(disconnect())}
            />
            {!connectionDialogOpen && feedback}
        </div>
    );
}

function quoteIdentifier(identifier: string, driver: DatabaseDriver) {
    const quote = driver === "mysql" ? "`" : '"';
    return `${quote}${identifier.replaceAll(quote, quote + quote)}${quote}`;
}

const sqliteAccessErrors = new Map([
    ["SQLITE_INVALID_PATH", "SQLiteデータベースのパスが無効です。"],
    ["SQLITE_FOLDER_PICKER_FAILED", "SQLiteフォルダの選択ダイアログを開けませんでした。"],
    ["SQLITE_FOLDER_MISMATCH", "SQLiteデータベース本体が入っているフォルダを選択してください。"],
    [
        "SQLITE_FILE_UNAVAILABLE",
        "選択したフォルダ内のSQLiteファイルにアクセスできません。データベースファイルを選び直してください。",
    ],
]);
