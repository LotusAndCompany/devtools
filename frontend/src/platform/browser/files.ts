import { NativeOperationError } from "@/shared/bridge/types";

const MiB = 1024 * 1024;
export const textFileTypes = {
    text: ".txt",
    data: ".json,.yaml,.yml,.toml",
    markdown: ".md,.markdown,.txt",
    html: ".html,.htm",
};

export async function pickFile(accept: string, maxMiB: number, signal: AbortSignal): Promise<File> {
    const file = await new Promise<File>((resolve, reject) => {
        const input = document.createElement("input");
        input.type = "file";
        input.accept = accept;
        const finish = (selection?: File) => {
            signal.removeEventListener("abort", abort);
            input.remove();
            if (selection) resolve(selection);
            else reject(new NativeOperationError("File selection was cancelled.", "CANCELLED"));
        };
        const abort = () => finish();
        signal.throwIfAborted();
        signal.addEventListener("abort", abort, { once: true });
        input.addEventListener("change", () => finish(input.files?.[0]), { once: true });
        input.addEventListener("cancel", abort, { once: true });
        input.hidden = true;
        document.body.append(input);
        input.click();
    });
    if (file.size > maxMiB * MiB) {
        throw new NativeOperationError(
            `File size is limited to ${maxMiB} MiB.`,
            "SIZE_LIMIT_EXCEEDED",
        );
    }
    return file;
}

export function downloadFile(contents: BlobPart, fileName: string, type: string) {
    const link = document.createElement("a");
    const url = URL.createObjectURL(new Blob([contents], { type }));
    link.href = url;
    link.download = fileName;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    return fileName;
}

export function decodeBase64(encoded: string): Uint8Array<ArrayBuffer> {
    return Uint8Array.from(atob(encoded), (character) => character.charCodeAt(0));
}

type FilePickers = Window & {
    showSaveFilePicker?: (options: {
        suggestedName: string;
        types: Array<{ accept: Record<string, string[]> }>;
        excludeAcceptAllOption: boolean;
    }) => Promise<FileSystemFileHandle>;
    showDirectoryPicker?: (options: { mode: "readwrite" }) => Promise<FileSystemDirectoryHandle>;
};

async function handlePicker<T>(open: Promise<T>): Promise<T> {
    try {
        return await open;
    } catch (error) {
        if (error instanceof DOMException && error.name === "AbortError") {
            throw new NativeOperationError("File selection was cancelled.", "CANCELLED");
        }
        throw error;
    }
}

export function pickSaveTarget(suggestedName: string, format: string) {
    const pickers = window as FilePickers;
    const extensions = format === "jpeg" ? [".jpg", ".jpeg"] : [`.${format}`];
    return pickers.showSaveFilePicker
        ? handlePicker(
              pickers.showSaveFilePicker({
                  suggestedName,
                  types: [{ accept: { [`image/${format}`]: extensions } }],
                  excludeAcceptAllOption: true,
              }),
          )
        : undefined;
}

export function pickDirectory() {
    const pickers = window as FilePickers;
    return pickers.showDirectoryPicker
        ? handlePicker(pickers.showDirectoryPicker({ mode: "readwrite" }))
        : undefined;
}

export async function saveToFile(
    handle: FileSystemFileHandle,
    bytes: Uint8Array<ArrayBuffer>,
    signal: AbortSignal,
) {
    signal.throwIfAborted();
    const stream = await handle.createWritable();
    try {
        signal.throwIfAborted();
        await stream.write(bytes);
        signal.throwIfAborted();
        await stream.close();
    } catch (error) {
        await stream.abort().catch(() => {});
        throw error;
    }
}
