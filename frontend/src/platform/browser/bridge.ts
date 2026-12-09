import { Effect } from "effect";
import { unzipSync } from "fflate";
import type { NativeBridge } from "@/shared/bridge/native-bridge";
import {
    BRIDGE_CONTRACT_VERSION,
    NativeOperationError,
    type ApplicationSettings,
    type BridgeEvent,
    type OperationInput,
    type OperationRequest,
    type PhraseTemplate,
    type RegexSettings,
} from "@/shared/bridge/types";
import {
    decodeBase64,
    downloadFile,
    pickDirectory,
    pickFile,
    pickSaveTarget,
    saveToFile,
    textFileTypes,
} from "./files";
import { sendBrowserRequest } from "./http";
import { createWasmClient } from "./wasm-client";
import { createBrowserDatabase } from "./sqlite";

const appSettings: ApplicationSettings = {
    language: navigator.language.toLowerCase().startsWith("ja") ? "ja_JP" : "en",
    theme: "system",
    showSidebarOnStartup: true,
    showLastToolOnStartup: false,
    alwaysOnTop: false,
    rememberWindowSize: false,
    rememberWindowPosition: false,
};

const regexSettings: RegexSettings = {
    pattern: "",
    testText: "",
    replacePattern: "",
    options: {
        global: true,
        caseInsensitive: false,
        multiline: false,
        dotMatchesEverything: false,
        useUnicodeProperties: false,
        extendedPatternSyntax: false,
    },
};

function readStorage<T>(key: string, fallback: T): T {
    try {
        const stored = localStorage.getItem(`petal:${key}`);
        return stored ? JSON.parse(stored) : fallback;
    } catch {
        return fallback;
    }
}

function saveStorage(key: string, data: unknown) {
    localStorage.setItem(`petal:${key}`, JSON.stringify(data));
    return { saved: true };
}

function phraseData(payload: OperationInput<"phraseData">) {
    const templates = readStorage<PhraseTemplate[]>("phrases", []);
    switch (payload.action) {
        case "list":
            return { templates };
        case "save": {
            const { title, content } = payload;
            const filename = payload.filename || `${crypto.randomUUID()}.txt`;
            const next = [
                ...templates.filter((item) => item.filename !== filename),
                { title, content, filename },
            ];
            next.sort((left, right) => left.title.localeCompare(right.title));
            saveStorage("phrases", next);
            return { filename };
        }
        case "delete":
            saveStorage(
                "phrases",
                templates.filter((item) => item.filename !== payload.filename),
            );
            return { deleted: true };
    }
}

async function runBrowserOperation(
    request: OperationRequest,
    signal: AbortSignal,
    wasm: ReturnType<typeof createWasmClient>,
    database: ReturnType<typeof createBrowserDatabase>,
): Promise<unknown> {
    const { operation, payload } = request;
    switch (operation) {
        case "getSettings":
            return readStorage("settings", appSettings);
        case "saveSettings":
            return saveStorage("settings", { ...readStorage("settings", appSettings), ...payload });
        case "saveLastUsedTool":
            return saveStorage("settings", {
                ...readStorage("settings", appSettings),
                lastUsedTool: payload.toolId,
            });
        case "regexSettings": {
            if (payload.action === "load") return readStorage("regex", regexSettings);
            const { pattern, testText, replacePattern, options } = payload;
            return saveStorage("regex", { pattern, testText, replacePattern, options });
        }
        case "phraseData":
            return phraseData(payload);
        case "imageTakeDropped":
            return { found: false };
        case "databaseHistory":
        case "databaseSelectFile":
        case "databaseConnect":
        case "databaseDisconnect":
        case "databaseQuery":
        case "databaseTables":
        case "databaseExport":
            return database(request, signal);
        case "sendHttpRequest":
            return sendBrowserRequest(payload, signal);
        case "copyToClipboard": {
            if ("text" in payload) {
                await navigator.clipboard.writeText(payload.text);
            } else {
                const png = payload.imageDataUrl.split(",")[1];
                const blob = new Blob([decodeBase64(png)], { type: "image/png" });
                await navigator.clipboard.write([new ClipboardItem({ "image/png": blob })]);
            }
            return { copied: true };
        }
        case "openTextFile": {
            const file = await pickFile(textFileTypes[payload.fileType ?? "text"], 1, signal);
            return {
                text: new TextDecoder("utf-8", { fatal: true }).decode(await file.arrayBuffer()),
                fileName: file.name,
            };
        }
        case "saveTextFile": {
            const name =
                payload.suggestedName ||
                `petal${textFileTypes[payload.fileType ?? "text"].split(",")[0]}`;
            return {
                fileName: downloadFile(payload.text, name, "text/plain;charset=utf-8"),
                bytesWritten: new TextEncoder().encode(payload.text).byteLength,
            };
        }
        case "imageOpen": {
            const file =
                payload.file ?? (await pickFile(".png,.jpg,.jpeg,.bmp,.gif,.webp", 32, signal));
            if (file.size > 32 * 1024 * 1024) {
                throw new NativeOperationError(
                    "Image files are limited to 32 MiB.",
                    "SIZE_LIMIT_EXCEEDED",
                );
            }
            return wasm({ ...request, payload: {} }, signal, {
                fileName: file.name,
                bytes: new Uint8Array(await file.arrayBuffer()),
            });
        }
        case "saveQrImage": {
            const result = (await wasm(request, signal)) as { png: string; fileName?: string };
            signal.throwIfAborted();
            return {
                fileName: downloadFile(
                    decodeBase64(result.png),
                    result.fileName ?? "qrcode.png",
                    "image/png",
                ),
            };
        }
        case "imageSave": {
            const target = await pickSaveTarget(
                payload.suggestedName ?? "image.png",
                payload.format ?? "png",
            );
            const result = (await wasm(request, signal)) as {
                encoded: string;
                fileName: string;
                contentType: string;
            };
            signal.throwIfAborted();
            const bytes = decodeBase64(result.encoded);
            if (target) {
                await saveToFile(target, bytes, signal);
                return { fileName: target.name };
            }
            return { fileName: downloadFile(bytes, result.fileName, result.contentType) };
        }
        case "imageSplit": {
            const directory = await pickDirectory();
            const { fileName, bytes } = (await wasm(request, signal)) as {
                fileName: string;
                bytes: Uint8Array<ArrayBuffer>;
            };
            signal.throwIfAborted();
            if (directory) {
                const folder = `petal-tiles-${crypto.randomUUID()}`;
                const target = await directory.getDirectoryHandle(folder, { create: true });
                try {
                    for (const [name, tile] of Object.entries(unzipSync(bytes))) {
                        signal.throwIfAborted();
                        const handle = await target.getFileHandle(name, { create: true });
                        await saveToFile(handle, new Uint8Array(tile), signal);
                    }
                } catch (error) {
                    await directory.removeEntry(folder, { recursive: true }).catch(() => {});
                    throw error;
                }
            } else {
                downloadFile(bytes, fileName, "application/zip");
            }
            return { saved: true };
        }
        case "getAboutInfo": {
            const [{ default: license }, { default: notices }] = await Promise.all([
                import("../../../../LICENSE?raw"),
                import("../../../../THIRD-PARTY-NOTICES.md?raw"),
            ]);
            return {
                appVersion: import.meta.env.PETAL_WEB_VERSION,
                revision: "unknown",
                buildEnvironment: "wasm32-unknown-unknown",
                runtime: "WebAssembly",
                copyright: "2025 © Lotus&Company Inc. All rights reserved.",
                licenseText: `## Petal application license (Apache-2.0)\n\n\`\`\`text\n${license}\n\`\`\`\n\n${notices}`,
            };
        }
        default:
            return wasm(request, signal);
    }
}

export function connectBrowserBridge(): Effect.Effect<NativeBridge> {
    const listeners = new Set<(event: BridgeEvent) => void>();
    const pending = new Map<string, AbortController>();
    const imageWasm = createWasmClient();
    const statelessWasm = createWasmClient(true);
    const wasm: ReturnType<typeof createWasmClient> = (request, signal, image) =>
        (request.operation.startsWith("image") ? imageWasm : statelessWasm)(request, signal, image);
    const database = createBrowserDatabase();
    const emit = (event: BridgeEvent) => {
        for (const listener of listeners) listener(event);
    };

    return Effect.succeed({
        contractVersion: BRIDGE_CONTRACT_VERSION,
        startOperation(request) {
            const { requestId, operation } = request;
            const controller = new AbortController();
            pending.set(requestId, controller);
            emit({ type: "started", requestId, operation });
            void runBrowserOperation(request, controller.signal, wasm, database).then(
                (result) => {
                    if (pending.delete(requestId)) emit({ type: "completed", requestId, result });
                },
                (error: unknown) => {
                    if (!pending.delete(requestId)) return;
                    if (error instanceof NativeOperationError && error.code === "CANCELLED") {
                        emit({ type: "cancelled", requestId });
                        return;
                    }
                    emit({
                        type: "failed",
                        requestId,
                        error: {
                            code: error instanceof NativeOperationError ? error.code : "IO_ERROR",
                            message: error instanceof Error ? error.message : String(error),
                        },
                    });
                },
            );
        },
        cancelOperation(requestId) {
            const controller = pending.get(requestId);
            if (!controller) return;
            pending.delete(requestId);
            controller.abort();
            emit({ type: "cancelled", requestId });
        },
        subscribe(listener) {
            listeners.add(listener);
            return () => {
                listeners.delete(listener);
            };
        },
    });
}
