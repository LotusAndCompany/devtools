import {
    NativeOperationError,
    type BridgeError,
    type OperationRequest,
} from "@/shared/bridge/types";

type ImageFile = { fileName: string; bytes: Uint8Array<ArrayBuffer> };
type Reply = { id: string; result?: unknown; error?: BridgeError };

export function createWasmClient(terminateOnCancel = false) {
    let worker: Worker | undefined;
    const pending = new Map<string, (reply: Reply) => void>();
    const moduleUrl = new URL("./wasm/petal_core.js", document.baseURI).href;

    function connect() {
        const next = new Worker(new URL("./wasm-worker.ts", import.meta.url), { type: "module" });
        next.addEventListener("message", ({ data }: MessageEvent<Reply>) =>
            pending.get(data.id)?.(data),
        );
        next.addEventListener("error", ({ message }) => {
            if (worker !== next) return;
            next.terminate();
            worker = undefined;
            for (const [id, finish] of pending) {
                finish({ id, error: { code: "WASM_ERROR", message } });
            }
        });
        return next;
    }

    const execute = (request: OperationRequest, signal: AbortSignal, image?: ImageFile) =>
        new Promise<unknown>((resolve, reject) => {
            signal.throwIfAborted();
            const current = (worker ??= connect());

            const clear = () => {
                pending.delete(request.requestId);
                signal.removeEventListener("abort", cancel);
            };
            const cancel = () => {
                clear();
                if (terminateOnCancel) {
                    current.terminate();
                    worker = undefined;
                }
                reject(signal.reason);
            };
            signal.addEventListener("abort", cancel, { once: true });
            pending.set(request.requestId, ({ result, error }) => {
                clear();
                if (error) reject(new NativeOperationError(error.message, error.code));
                else resolve(result);
            });
            try {
                current.postMessage(
                    {
                        id: request.requestId,
                        moduleUrl,
                        operation: request.operation,
                        payload: request.payload,
                        image,
                    },
                    image ? [image.bytes.buffer] : [],
                );
            } catch (error) {
                clear();
                reject(error);
            }
        });
    if (!terminateOnCancel) return execute;

    // One job owns the stateless Worker at a time so cancelling cannot discard other operations.
    let tail = Promise.resolve();
    return (request: OperationRequest, signal: AbortSignal, image?: ImageFile) => {
        const result = tail.then(() => execute(request, signal, image));
        tail = result.then(
            () => undefined,
            () => undefined,
        );
        return result;
    };
}
