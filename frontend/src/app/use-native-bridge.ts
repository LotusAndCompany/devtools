import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { Effect } from "effect";
import {
    BRIDGE_CONTRACT_VERSION,
    NativeOperationError,
    OperationCancelledError,
    type ImageTakeDroppedResult,
    type OperationInput,
    type OperationName,
    type OperationOutput,
    type OperationRequest,
    type OperationRunner,
    type BridgeEvent,
} from "@/shared/bridge/types";
import { connectTauriBridge } from "@/platform/tauri/bridge";
import { runNativeOperation } from "@/shared/bridge/operation-client";
import type { NativeBridge } from "@/shared/bridge/native-bridge";
import { forkUiEffect, runUiEffect } from "@/shared/effect";
import { toast } from "@/shared/components/ui/toast";
import { text } from "@/shared/tool-page";
import { toolForPage, type PageId } from "./tool-registry";
import type { DroppedImage } from "@/features/image";
import type { Locale } from "@/shared/types";

type UseNativeBridgeOptions = {
    locale: Locale;
    activePage: PageId;
    onNavigate: (route: string) => void;
    onDroppedImage: (result: ImageTakeDroppedResult) => void;
    onStartupSettings: (settings: Partial<OperationOutput<"getSettings">>) => void;
};

export function useNativeBridge({
    locale,
    activePage,
    onNavigate,
    onDroppedImage,
    onStartupSettings,
}: UseNativeBridgeOptions) {
    const [bridge, setBridge] = useState<NativeBridge | null>(null);
    const [bridgeError, setBridgeError] = useState<string | null>(null);
    const localeRef = useRef(locale);

    useLayoutEffect(() => {
        localeRef.current = locale;
    }, [locale]);

    const runWithBridge = useCallback(
        <Name extends OperationName>(
            native: NativeBridge,
            operation: Name,
            payload: OperationInput<Name>,
        ) => {
            const requestId = crypto.randomUUID().replaceAll("-", "");
            const request: OperationRequest<Name> = {
                contractVersion: BRIDGE_CONTRACT_VERSION,
                requestId,
                operation,
                payload,
            };
            return runNativeOperation(
                native,
                request,
                localeRef.current === "ja" ? "処理をキャンセルしました。" : "Operation cancelled.",
            );
        },
        [],
    );

    useEffect(() => {
        let mounted = true;
        let unsubscribe: (() => void) | undefined;
        let native: NativeBridge | null = null;
        const takeDroppedImage = (connected: NativeBridge) =>
            runWithBridge(connected, "imageTakeDropped", {}).pipe(
                Effect.catch((reason) =>
                    Effect.sync((): ImageTakeDroppedResult => {
                        if (mounted && !(reason instanceof OperationCancelledError)) {
                            toast.add({
                                title: text(
                                    localeRef.current,
                                    "Could not open the dropped image",
                                    "ドロップした画像を開けませんでした",
                                ),
                                description: reason.message,
                                type: "error",
                            });
                        }
                        return { found: false };
                    }),
                ),
            );
        const onEvent = (event: BridgeEvent) => {
            if (event.type === "imageDropAvailable") {
                if (native) {
                    runUiEffect(
                        takeDroppedImage(native).pipe(
                            Effect.tap((result) => Effect.sync(() => onDroppedImage(result))),
                        ),
                    );
                }
                return;
            }
            if (event.type === "navigate") onNavigate(event.route);
        };
        const setup = Effect.gen(function* () {
            const connected = yield* connectTauriBridge();
            if (!mounted) return;
            native = connected;
            unsubscribe = connected.subscribe(onEvent);

            const [droppedImageResult, settings] = yield* Effect.all(
                [
                    takeDroppedImage(connected),
                    runWithBridge(connected, "getSettings", {}).pipe(
                        Effect.catch(() =>
                            Effect.succeed<Partial<OperationOutput<"getSettings">>>({}),
                        ),
                    ),
                ],
                { concurrency: "unbounded" },
            );
            if (mounted && droppedImageResult.found) {
                yield* Effect.sync(() => onDroppedImage(droppedImageResult));
            }
            if (mounted) {
                yield* Effect.sync(() => {
                    onStartupSettings(settings);
                    setBridge(connected);
                });
            }
        }).pipe(
            Effect.catch((cause) =>
                Effect.sync(() => {
                    if (mounted) {
                        setBridgeError(cause instanceof Error ? cause.message : String(cause));
                    }
                }),
            ),
        );
        const interruptSetup = forkUiEffect(setup);
        return () => {
            mounted = false;
            unsubscribe?.();
            interruptSetup();
        };
        // oxlint-disable-next-line react/exhaustive-effect-dependencies -- runWithBridge is stable
    }, [onDroppedImage, onNavigate, onStartupSettings, runWithBridge]);

    const run: OperationRunner = useCallback(
        <Name extends OperationName>(operation: Name, payload: OperationInput<Name>) => {
            if (!bridge) {
                return Effect.fail(
                    new NativeOperationError(
                        bridgeError
                            ? `${locale === "ja" ? "ネイティブ連携エラー" : "Native bridge error"}: ${bridgeError}`
                            : locale === "ja"
                              ? "ネイティブ連携に接続していません。"
                              : "Native services are not connected.",
                        "NOT_CONNECTED",
                    ),
                );
            }
            return runWithBridge(bridge, operation, payload);
        },
        [bridge, bridgeError, locale, runWithBridge],
    );

    useEffect(() => {
        const nativeId = toolForPage(activePage)?.nativeId;
        if (!bridge || !nativeId) return;
        runUiEffect(
            runWithBridge(bridge, "saveLastUsedTool", { toolId: nativeId }).pipe(
                Effect.catch(() => Effect.void),
            ),
        );
        // oxlint-disable-next-line react/exhaustive-effect-dependencies -- runWithBridge is stable
    }, [activePage, bridge, runWithBridge]);

    return { run, startupReady: bridge !== null || bridgeError !== null };
}

export function useDroppedImage(
    openPage: (page: PageId) => void,
): [DroppedImage | null, (result: ImageTakeDroppedResult) => void, (id: string) => void] {
    const [droppedImage, setDroppedImage] = useState<DroppedImage | null>(null);
    const accept = useCallback(
        (result: ImageTakeDroppedResult) => {
            if (!result.found || !result.imageDataUrl) return;
            openPage("image");
            setDroppedImage({
                id: crypto.randomUUID(),
                imageDataUrl: result.imageDataUrl,
                fileName: result.fileName,
                width: result.width,
                height: result.height,
            });
        },
        [openPage],
    );
    const clear = useCallback((id: string) => {
        setDroppedImage((current) => (current?.id === id ? null : current));
    }, []);
    return [droppedImage, accept, clear];
}
