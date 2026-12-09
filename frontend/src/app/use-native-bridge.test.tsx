import { act, renderHook, waitFor } from "@testing-library/react";
import { Effect } from "effect";
import { expect, it, vi } from "vitest";
import { connectTauriBridge } from "@/platform/tauri/bridge";
import type { NativeBridge } from "@/shared/bridge/native-bridge";
import { BRIDGE_CONTRACT_VERSION, type BridgeEvent } from "@/shared/bridge/types";
import { toast } from "@/shared/components/ui/toast";
import { useNativeBridge } from "./use-native-bridge";

vi.mock("@/platform/tauri/bridge", () => ({
    connectTauriBridge: vi.fn<typeof connectTauriBridge>(),
}));

it("reports dropped image errors and passes the legacy import warning through at startup", async () => {
    const listeners = new Set<(event: BridgeEvent) => void>();
    const emit = (event: BridgeEvent) => {
        listeners.forEach((listener) => listener(event));
    };
    let failImageOpen = false;
    const native: NativeBridge = {
        contractVersion: BRIDGE_CONTRACT_VERSION,
        subscribe(listener) {
            listeners.add(listener);
            return () => listeners.delete(listener);
        },
        cancelOperation: vi.fn<NativeBridge["cancelOperation"]>(),
        startOperation({ operation, requestId }) {
            if (operation === "imageTakeDropped" && failImageOpen) {
                emit({
                    type: "failed",
                    requestId,
                    error: {
                        code: "INVALID_INPUT",
                        message: "The selected file is not a supported image.",
                    },
                });
                return;
            }
            const result =
                operation === "imageTakeDropped"
                    ? { found: false }
                    : {
                          language: "ja_JP",
                          theme: "system",
                          showSidebarOnStartup: true,
                          showLastToolOnStartup: false,
                          alwaysOnTop: false,
                          rememberWindowSize: true,
                          rememberWindowPosition: true,
                          legacySettingsImportFailed: true,
                      };
            emit({ type: "completed", requestId, result });
        },
    };
    vi.mocked(connectTauriBridge).mockReturnValue(Effect.succeed(native));
    type Options = Parameters<typeof useNativeBridge>[0];
    const onStartupSettings = vi.fn<Options["onStartupSettings"]>();
    const onDroppedImage = vi.fn<Options["onDroppedImage"]>();
    const notification = vi.spyOn(toast, "add");
    const options = {
        locale: "ja" as const,
        activePage: "welcome" as const,
        onNavigate: vi.fn<Options["onNavigate"]>(),
        onDroppedImage,
        onStartupSettings,
    };
    try {
        const { result } = renderHook(() => useNativeBridge(options));
        await waitFor(() => expect(result.current.startupReady).toBe(true));
        expect(onStartupSettings).toHaveBeenCalledWith(
            expect.objectContaining({ legacySettingsImportFailed: true }),
        );
        failImageOpen = true;
        act(() => emit({ type: "imageDropAvailable" }));
        await waitFor(() =>
            expect(notification).toHaveBeenCalledWith(
                expect.objectContaining({
                    type: "error",
                    title: "ドロップした画像を開けませんでした",
                }),
            ),
        );
        expect(onDroppedImage).not.toHaveBeenCalledWith(expect.objectContaining({ found: true }));
    } finally {
        notification.mockRestore();
    }
});
