import { WelcomePage } from "@/features/home";
import type { ImagePageProps } from "@/features/image";
import { toolForPage, titleFor, tools, type PageId, type ToolDefinition } from "./tool-registry";
import type { Locale, ToolPageProps } from "@/shared/types";

type ToolStageProps = {
    activePage: PageId;
    locale: Locale;
    run: ToolPageProps["run"];
    databaseNavigationVersion: number;
    droppedImage: ImagePageProps["droppedImage"];
    onDroppedImageConsumed: ImagePageProps["onDroppedImageConsumed"];
    onNavigate: (page: PageId) => void;
};

export function ToolStage({
    activePage,
    locale,
    run,
    databaseNavigationVersion,
    droppedImage,
    onDroppedImageConsumed,
    onNavigate,
}: ToolStageProps) {
    const activeTool = toolForPage(activePage);
    const keepAliveTools = tools.filter((tool) => tool.keepAlive);
    const renderTool = ({ id, screen: Screen }: ToolDefinition) => {
        const pageProps = { locale, run, active: activePage === id };
        if (id === "db") {
            return (
                <Screen
                    key={id}
                    {...pageProps}
                    databaseNavigationVersion={databaseNavigationVersion}
                />
            );
        }
        if (id === "image") {
            return (
                <Screen
                    key={id}
                    {...pageProps}
                    droppedImage={droppedImage}
                    onDroppedImageConsumed={onDroppedImageConsumed}
                />
            );
        }
        return <Screen key={id} {...pageProps} />;
    };

    return (
        <div data-slot="page-stack" className="flex-1 min-h-0 overflow-auto bg-background">
            {activePage === "welcome" || !activeTool?.keepAlive ? (
                <section
                    className="min-h-full"
                    data-slot="page-host"
                    data-page={activePage}
                    aria-label={titleFor(activePage, locale)}
                >
                    {activePage === "welcome" ? (
                        <WelcomePage locale={locale} onOpen={onNavigate} tools={tools} />
                    ) : activeTool ? (
                        renderTool(activeTool)
                    ) : null}
                </section>
            ) : null}
            {keepAliveTools.map((tool) => (
                <section
                    key={tool.id}
                    className="min-h-full [&[hidden]]:hidden"
                    data-slot="page-host"
                    data-page={tool.id}
                    aria-label={titleFor(tool.id, locale)}
                    hidden={activePage !== tool.id}
                >
                    {renderTool(tool)}
                </section>
            ))}
        </div>
    );
}
