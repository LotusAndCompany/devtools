import { toolPage, toolbarRow, mutedText } from "@/shared/layout-classes";
import { useEffect, useState, type MouseEvent } from "react";
import { Effect } from "effect";
import { Button } from "@/shared/components/ui/button";
import { SelectControl } from "@/shared/components/select-control";
import { toast } from "@/shared/components/ui/toast";
import { runUiEffect } from "@/shared/effect";
import type {
    ImageEditInput,
    ImagePreviewResult,
    ImageSaveFormat,
    ImageSplitInput,
} from "@/shared/bridge/types";
import { Heading, OutputMessage, text, useOperation } from "@/shared/tool-page";
import type { ToolPageProps } from "@/shared/types";
import { ImageEditControls } from "./image-edit-controls";
import { ImagePreview } from "./image-preview";
import { ImageSplitControls } from "./image-split-controls";

export function ImagePage({
    locale,
    run,
    active,
    droppedImage,
    onDroppedImageConsumed,
}: ToolPageProps) {
    const { busy, error, execute, setError } = useOperation(run);
    const browser = import.meta.env.MODE === "web";
    const [format, setFormat] = useState<ImageSaveFormat>("png");
    const [image, setImage] = useState("");
    const [fileName, setFileName] = useState("");
    const [width, setWidth] = useState(0);
    const [height, setHeight] = useState(0);
    const [targetWidth, setTargetWidth] = useState("800");
    const [targetHeight, setTargetHeight] = useState("600");
    const [horizontalScale, setHorizontalScale] = useState("100");
    const [verticalScale, setVerticalScale] = useState("100");
    const [keepAspect, setKeepAspect] = useState(false);
    const [smooth, setSmooth] = useState(true);
    const [transparency, setTransparency] = useState("1");
    const [tolerance, setTolerance] = useState("0.1");
    const [colorMode, setColorMode] = useState<"rgb" | "hsl" | "hsv">("rgb");
    const [contiguousOnly, setContiguousOnly] = useState(true);
    const [splitMode, setSplitMode] = useState<"division" | "cell-size">("division");
    const [horizontalDivisions, setHorizontalDivisions] = useState("2");
    const [verticalDivisions, setVerticalDivisions] = useState("2");
    const [cellWidth, setCellWidth] = useState("128");
    const [cellHeight, setCellHeight] = useState("128");
    const [ignoreRemainders, setIgnoreRemainders] = useState(true);

    const updateImage = (result: ImagePreviewResult) => {
        setImage(result.imageDataUrl);
        setWidth(result.width);
        setHeight(result.height);
        if (result.fileName) setFileName(result.fileName);
    };
    useEffect(() => {
        if (!active || !droppedImage) return;
        // oxlint-disable-next-line react/set-state-in-effect -- mirror a dropped-file event from the parent prop
        setImage(droppedImage.imageDataUrl);
        setFileName(droppedImage.fileName);
        setWidth(droppedImage.width);
        setHeight(droppedImage.height);
        onDroppedImageConsumed?.(droppedImage.id);
    }, [active, droppedImage, onDroppedImageConsumed]);
    const performEdit = (input: ImageEditInput) =>
        Effect.gen(function* () {
            const result = yield* execute("imageEdit", input);
            if (result) yield* Effect.sync(() => updateImage(result));
        });
    const open = (file?: File) =>
        Effect.gen(function* () {
            const result = yield* execute("imageOpen", file ? { file } : {});
            if (result) yield* Effect.sync(() => updateImage(result));
        });
    const save = () =>
        Effect.gen(function* () {
            const extension = format === "jpeg" ? "jpg" : format;
            const result = yield* execute(
                "imageSave",
                browser
                    ? {
                          format,
                          suggestedName: `${fileName.replace(/\.[^.]+$/, "")}-edited.${extension}`,
                      }
                    : {},
            );
            if (result)
                yield* Effect.sync(() => {
                    if (!browser) setFileName(result.fileName || fileName);
                    toast.add({
                        title: text(
                            locale,
                            `Saved ${result.fileName}.`,
                            `${result.fileName}を保存しました。`,
                        ),
                        type: "success",
                    });
                });
        });
    const split = () => {
        const input: ImageSplitInput =
            splitMode === "division"
                ? {
                      mode: "division",
                      horizontalDivisions: Number(horizontalDivisions),
                      verticalDivisions: Number(verticalDivisions),
                      ignoreRemainders,
                  }
                : {
                      mode: "cell-size",
                      cellWidth: Number(cellWidth),
                      cellHeight: Number(cellHeight),
                      ignoreRemainders,
                  };
        return execute("imageSplit", input).pipe(
            Effect.tap((result) =>
                Effect.sync(() => {
                    if (result)
                        toast.add({
                            title: text(
                                locale,
                                "Image tiles saved.",
                                "画像を分割して保存しました。",
                            ),
                            type: "success",
                        });
                }),
            ),
        );
    };
    const chooseTransparentPoint = (event: MouseEvent<HTMLImageElement>) => {
        const rect = event.currentTarget.getBoundingClientRect();
        const x = Math.max(
            0,
            Math.min(width - 1, Math.floor(((event.clientX - rect.left) * width) / rect.width)),
        );
        const y = Math.max(
            0,
            Math.min(height - 1, Math.floor(((event.clientY - rect.top) * height) / rect.height)),
        );
        runUiEffect(
            performEdit({
                action: "transparent",
                x,
                y,
                transparency: Number(transparency),
                tolerance: Number(tolerance),
                colorMode,
                contiguousOnly,
            }),
        );
    };

    return (
        <div
            className={toolPage}
            onDragOver={
                browser
                    ? (event) => {
                          if (event.dataTransfer.types.includes("Files")) event.preventDefault();
                      }
                    : undefined
            }
            onDrop={
                browser
                    ? (event) => {
                          if (!event.dataTransfer.types.includes("Files")) return;
                          event.preventDefault();
                          const [file] = event.dataTransfer.files;
                          if (file && !busy) runUiEffect(open(file));
                      }
                    : undefined
            }
        >
            <Heading title={text(locale, "Image Editor", "画像編集")} />
            <div className={toolbarRow}>
                <Button variant="outline" onClick={() => runUiEffect(open())} disabled={busy}>
                    {text(locale, "Open image", "画像を開く")}
                </Button>
                <Button
                    variant="outline"
                    onClick={() =>
                        runUiEffect(
                            execute("imageReset", {}).pipe(
                                Effect.tap((result) =>
                                    Effect.sync(() => {
                                        if (result) updateImage(result);
                                    }),
                                ),
                            ),
                        )
                    }
                    disabled={busy || !image}
                >
                    {text(locale, "Reset", "リセット")}
                </Button>
                {browser && (
                    <SelectControl
                        aria-label={text(locale, "Image format", "画像形式")}
                        className="w-auto min-w-[96px]"
                        value={format}
                        onValueChange={setFormat}
                        disabled={busy || !image}
                        options={[
                            { value: "png", label: "PNG" },
                            { value: "jpeg", label: "JPEG" },
                            { value: "webp", label: "WebP" },
                            { value: "gif", label: "GIF" },
                            { value: "bmp", label: "BMP" },
                        ]}
                    />
                )}
                <Button onClick={() => runUiEffect(save())} disabled={busy || !image}>
                    {text(locale, "Save image", "画像を保存")}
                </Button>
                <span className={mutedText}>
                    {fileName}
                    {image ? ` · ${width} × ${height}` : ""}
                </span>
            </div>
            <OutputMessage locale={locale} error={error} onDismiss={() => setError("")} />
            <div className="grid grid-cols-[minmax(0,_1.2fr)_minmax(310px,_0.8fr)] gap-(--space-16) items-start [@media(max-width:900px)]:grid-cols-1">
                <ImagePreview
                    locale={locale}
                    image={image}
                    onChooseTransparentPoint={chooseTransparentPoint}
                />
                <div className="flex flex-col gap-(--space-12) [&_.input-card]:[--card-spacing:var(--space-12)] [&_.code-area]:min-h-[70px]">
                    <ImageEditControls
                        locale={locale}
                        busy={busy}
                        hasImage={Boolean(image)}
                        targetWidth={targetWidth}
                        targetHeight={targetHeight}
                        horizontalScale={horizontalScale}
                        verticalScale={verticalScale}
                        keepAspect={keepAspect}
                        smooth={smooth}
                        colorMode={colorMode}
                        tolerance={tolerance}
                        transparency={transparency}
                        contiguousOnly={contiguousOnly}
                        setTargetWidth={setTargetWidth}
                        setTargetHeight={setTargetHeight}
                        setHorizontalScale={setHorizontalScale}
                        setVerticalScale={setVerticalScale}
                        setKeepAspect={setKeepAspect}
                        setSmooth={setSmooth}
                        setColorMode={setColorMode}
                        setTolerance={setTolerance}
                        setTransparency={setTransparency}
                        setContiguousOnly={setContiguousOnly}
                        onEdit={(input) => runUiEffect(performEdit(input))}
                    />
                    <ImageSplitControls
                        locale={locale}
                        busy={busy}
                        hasImage={Boolean(image)}
                        splitMode={splitMode}
                        horizontalDivisions={horizontalDivisions}
                        verticalDivisions={verticalDivisions}
                        cellWidth={cellWidth}
                        cellHeight={cellHeight}
                        ignoreRemainders={ignoreRemainders}
                        setSplitMode={setSplitMode}
                        setHorizontalDivisions={setHorizontalDivisions}
                        setVerticalDivisions={setVerticalDivisions}
                        setCellWidth={setCellWidth}
                        setCellHeight={setCellHeight}
                        setIgnoreRemainders={setIgnoreRemainders}
                        onSplit={() => runUiEffect(split())}
                    />
                </div>
            </div>
        </div>
    );
}
