import {
    NativeOperationError,
    type HttpResponse,
    type OperationInput,
} from "@/shared/bridge/types";

export async function sendBrowserRequest(
    request: OperationInput<"sendHttpRequest">,
    signal: AbortSignal,
): Promise<HttpResponse> {
    const url = URL.parse(request.url);
    if (!url || !["http:", "https:"].includes(url.protocol)) {
        throw new NativeOperationError("Enter a valid HTTP or HTTPS URL.", "INVALID_INPUT");
    }
    if (request.parameters.length) {
        url.search = "";
        for (const { key, value } of request.parameters) {
            if (key) url.searchParams.append(key, value);
        }
    }
    const headers = new Headers({ "Content-Type": "application/json" });
    for (const [name, value] of Object.entries(request.headers)) {
        headers.set(name.trim(), value);
    }
    if (request.username && request.password) {
        const bytes = new TextEncoder().encode(`${request.username}:${request.password}`);
        headers.set(
            "Authorization",
            `Basic ${btoa(Array.from(bytes, (byte) => String.fromCharCode(byte)).join(""))}`,
        );
    }

    const started = performance.now();
    const elapsedMs = () => Math.round(performance.now() - started);
    const timeout = AbortSignal.timeout(30_000);
    try {
        const response = await fetch(url, {
            method: request.method,
            headers,
            body: ["POST", "PUT"].includes(request.method) ? request.body : undefined,
            credentials: "omit",
            referrerPolicy: "no-referrer",
            signal: AbortSignal.any([signal, timeout]),
        });
        const reader = response.body?.getReader();
        const decoder = new TextDecoder();
        let bytes = 0;
        let body = "";
        if (reader) {
            for (;;) {
                const chunk = await reader.read();
                if (chunk.done) break;
                bytes += chunk.value.byteLength;
                if (bytes > 4 * 1024 * 1024) {
                    await reader.cancel();
                    throw new NativeOperationError(
                        "HTTP response body is limited to 4 MiB.",
                        "SIZE_LIMIT_EXCEEDED",
                    );
                }
                body += decoder.decode(chunk.value, { stream: true });
            }
            body += decoder.decode();
        }
        return {
            status: response.status,
            reason: response.statusText,
            elapsedMs: elapsedMs(),
            errorCode: response.ok ? 0 : response.status,
            error: response.ok ? "" : response.statusText || `HTTP ${response.status}`,
            body,
            bytes,
        };
    } catch (error) {
        signal.throwIfAborted();
        if (error instanceof NativeOperationError) throw error;
        return {
            status: 0,
            reason: "",
            elapsedMs: elapsedMs(),
            errorCode: timeout.aborted ? 4 : 99,
            error: timeout.aborted
                ? "Operation timed out."
                : "Browser request failed. The endpoint may require CORS.",
            body: "",
            bytes: 0,
        };
    }
}
