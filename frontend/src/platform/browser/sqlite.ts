import {
    NativeOperationError,
    type BridgeError,
    type OperationRequest,
    type OperationOutput,
} from "@/shared/bridge/types";
import { downloadFile, pickFile } from "./files";

type SQLiteRequest = Extract<OperationRequest, { operation: `database${string}` }>;
type WorkerQuery =
    | { action: "connect"; bytes: ArrayBuffer }
    | { action: "tables" | "disconnect" | "export" }
    | { action: "query"; sql: string };

export function createBrowserDatabase() {
    let selected: File | undefined;
    let connectedName = "";
    let worker: Worker | undefined;
    const outstanding = new Map<
        string,
        (error: BridgeError | undefined, result?: unknown) => void
    >();

    function reset(error: BridgeError) {
        worker?.terminate();
        worker = undefined;
        connectedName = "";
        for (const finish of outstanding.values()) finish(error);
    }

    function connect() {
        const next = new Worker(new URL("./sqlite-worker.ts", import.meta.url), { type: "module" });
        next.addEventListener("message", ({ data }) =>
            outstanding.get(data.id)?.(data.error, data.result),
        );
        next.addEventListener("error", () =>
            reset({
                code: "NOT_CONNECTED",
                message: "The SQLite worker stopped. Reconnect to the file.",
            }),
        );
        return next;
    }

    function call(id: string, query: WorkerQuery, signal: AbortSignal) {
        return new Promise<unknown>((resolve, reject) => {
            signal.throwIfAborted();
            const current = (worker ??= connect());
            const finish = (error?: BridgeError, result?: unknown) => {
                clearTimeout(timer);
                outstanding.delete(id);
                if (error) reject(new NativeOperationError(error.message, error.code));
                else resolve(result);
            };
            const timer = setTimeout(
                () =>
                    reset({
                        code: "TIMEOUT",
                        message:
                            "The SQL operation timed out. The database was disconnected and unexported changes were discarded.",
                    }),
                30_000,
            );
            outstanding.set(id, finish);
            try {
                current.postMessage({ id, query }, query.action === "connect" ? [query.bytes] : []);
            } catch (error) {
                finish({ code: "IO_ERROR", message: String(error) });
            }
        });
    }

    return async (request: SQLiteRequest, signal: AbortSignal): Promise<unknown> => {
        const { operation, payload, requestId } = request;
        switch (operation) {
            case "databaseHistory":
                return {
                    history: [],
                    selectedFileName: selected?.name ?? "",
                    connected: Boolean(connectedName),
                    connectedType: connectedName ? "sqlite" : "",
                };
            case "databaseSelectFile": {
                const file = await pickFile(".db,.sqlite,.sqlite3", 64, signal);
                signal.throwIfAborted();
                selected = file;
                return { selected: true, fileName: file.name };
            }
            case "databaseConnect": {
                if (!("type" in payload) || payload.type !== "sqlite") {
                    throw new NativeOperationError(
                        "Only local SQLite files are supported in the browser.",
                        "UNSUPPORTED_OPERATION",
                    );
                }
                const file = selected;
                if (!file)
                    throw new NativeOperationError("Choose a SQLite file first.", "INVALID_INPUT");
                const bytes = await file.arrayBuffer();
                const { tables } = (await call(
                    requestId,
                    { action: "connect", bytes },
                    signal,
                )) as OperationOutput<"databaseTables">;
                connectedName = file.name;
                return { connected: true, displayName: `SQLite: ${file.name}`, tables };
            }
            case "databaseDisconnect":
                await call(requestId, { action: "disconnect" }, signal);
                connectedName = "";
                selected = undefined;
                return { disconnected: true };
            case "databaseTables":
                return call(requestId, { action: "tables" }, signal);
            case "databaseQuery":
                return call(requestId, { action: "query", sql: payload.sql }, signal);
            case "databaseExport": {
                const fileName = `${connectedName.replace(/\.[^.]+$/, "")}-export.sqlite`;
                const bytes = (await call(
                    requestId,
                    { action: "export" },
                    signal,
                )) as Uint8Array<ArrayBuffer>;
                signal.throwIfAborted();
                return { fileName: downloadFile(bytes, fileName, "application/vnd.sqlite3") };
            }
        }
    };
}
