import { Button } from "@/shared/components/ui/button";
import type { LucideIcon } from "lucide-react";
import type { Locale, ToolId } from "@/shared/types";

type HomeTool = {
    id: ToolId;
    en: string;
    ja: string;
    detailEn: string;
    detailJa: string;
    icon: LucideIcon;
};

export function WelcomePage({
    locale,
    onOpen,
    tools,
}: {
    locale: Locale;
    onOpen: (page: ToolId) => void;
    tools: HomeTool[];
}) {
    return (
        <div className="max-w-(--content-max-width) mx-auto my-0 px-(--space-28) pt-(--space-24) pb-(--space-40) [@media(max-width:900px)]:px-(--space-16) [@media(max-width:900px)]:pt-(--space-20) [@media(max-width:900px)]:pb-(--space-32)">
            <div className="grid grid-cols-[repeat(auto-fit,_minmax(205px,_1fr))] gap-(--space-12)">
                {tools.map((tool) => {
                    const ToolIcon = tool.icon;
                    return (
                        <Button
                            key={tool.id}
                            variant="ghost"
                            className="h-auto min-h-[104px] flex-col items-start justify-start rounded-(--radius-tile) bg-card py-(--space-16) text-left transition-[border-color,transform] hover:-translate-y-px hover:border-[color-mix(in_oklab,_var(--primary)_40%,_var(--border))]"
                            onClick={() => onOpen(tool.id)}
                        >
                            <ToolIcon className="text-muted-foreground" aria-hidden="true" />
                            <strong className="text-(length:--font-size-label)">
                                {locale === "ja" ? tool.ja : tool.en}
                            </strong>
                            <span className="text-muted-foreground text-(length:--font-size-caption) leading-(--line-height-compact)">
                                {locale === "ja" ? tool.detailJa : tool.detailEn}
                            </span>
                        </Button>
                    );
                })}
            </div>
        </div>
    );
}
