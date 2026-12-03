import { toolCard, emptyState } from "@/shared/layout-classes";
import type { MouseEvent } from "react";
import { cn } from "@/shared/lib/utils";
import { Card, CardContent } from "@/shared/components/ui/card";
import { Empty, EmptyDescription, EmptyHeader } from "@/shared/components/ui/empty";
import { text } from "@/shared/tool-page";
import type { Locale } from "@/shared/types";

interface ImagePreviewProps {
    locale: Locale;
    image: string;
    onChooseTransparentPoint: (event: MouseEvent<HTMLImageElement>) => void;
}

export function ImagePreview({ locale, image, onChooseTransparentPoint }: ImagePreviewProps) {
    return (
        <Card
            className={cn(
                toolCard,
                "sticky top-0 grid min-h-[300px] max-h-[75vh] place-items-center overflow-auto border-dashed rounded-(--radius-tile) bg-card [background-image:repeating-conic-gradient(var(--muted)_0%_25%,transparent_0%_50%)] [background-size:18px_18px] [@media(max-width:900px)]:static",
                "p-0",
            )}
        >
            <CardContent className="p-0">
                {image ? (
                    <img
                        className="block max-h-[72vh] max-w-full cursor-crosshair object-contain"
                        src={image}
                        alt={text(
                            locale,
                            "Editable image preview. Click to select a color for transparency.",
                            "編集プレビュー。クリックして透明化する色を選択。",
                        )}
                        onClick={onChooseTransparentPoint}
                    />
                ) : (
                    <Empty className={emptyState}>
                        <EmptyHeader>
                            <EmptyDescription>
                                {text(
                                    locale,
                                    "Open an image to begin.",
                                    "画像を開いて編集を始めてください。",
                                )}
                            </EmptyDescription>
                        </EmptyHeader>
                    </Empty>
                )}
            </CardContent>
        </Card>
    );
}
