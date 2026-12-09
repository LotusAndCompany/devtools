import { zipSync } from "fflate";

type WasmModule = {
    default: () => Promise<unknown>;
    execute: (operation: string, payload: string) => string;
    open_image: (fileName: string, bytes: Uint8Array) => string;
};

type Request = {
    id: string;
    moduleUrl: string;
    operation: string;
    payload: unknown;
    image?: { fileName: string; bytes: Uint8Array };
};

let loaded: Promise<WasmModule> | undefined;
const post = self.postMessage.bind(self);

self.addEventListener("message", async ({ data }: MessageEvent<Request>) => {
    const { id, moduleUrl, operation, payload, image } = data;
    try {
        loaded ??= import(/* @vite-ignore */ moduleUrl).then(async (module: WasmModule) => {
            await module.default();
            return module;
        });
        const wasm = await loaded;
        const response = image
            ? wasm.open_image(image.fileName, image.bytes)
            : wasm.execute(operation, JSON.stringify(payload));
        const reply = JSON.parse(response);
        if (operation === "imageSplit" && reply.result) {
            const { fileName, files } = reply.result as {
                fileName: string;
                files: Record<string, string>;
            };
            const bytes = zipSync(
                Object.fromEntries(
                    Object.entries(files).map(([name, png]) => [
                        name,
                        Uint8Array.from(atob(png), (character) => character.charCodeAt(0)),
                    ]),
                ),
                { level: 0 },
            );
            post({ id, result: { fileName, bytes } }, { transfer: [bytes.buffer] });
            return;
        }
        post({ id, ...reply });
    } catch (error) {
        post({
            id,
            error: {
                code: "WASM_ERROR",
                message: error instanceof Error ? error.message : String(error),
            },
        });
    }
});
