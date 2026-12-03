import { WelcomePage } from "@/features/home";
import { toolForPage, titleFor, tools, type PageId } from "./tool-registry";
import type { Locale, ToolPageProps } from "@/shared/types";

type ToolStageProps = {
    activePage: PageId;
    locale: Locale;
    run: ToolPageProps["run"];
    databaseNavigationVersion: number;
    droppedImage: ToolPageProps["droppedImage"];
    onDroppedImageConsumed: ToolPageProps["onDroppedImageConsumed"];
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
    const ActiveScreen = activeTool?.screen;
    const keepAliveTools = tools.filter((tool) => tool.keepAlive);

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
                    ) : ActiveScreen ? (
                        <ActiveScreen
                            key={activePage}
                            locale={locale}
                            run={run}
                            active
                            droppedImage={droppedImage}
                            onDroppedImageConsumed={onDroppedImageConsumed}
                        />
                    ) : null}
                </section>
            ) : null}
            {keepAliveTools.map(({ id, screen: Screen }) => (
                <section
                    key={id}
                    className="min-h-full [&[hidden]]:hidden"
                    data-slot="page-host"
                    data-page={id}
                    aria-label={titleFor(id, locale)}
                    hidden={activePage !== id}
                >
                    <Screen
                        locale={locale}
                        run={run}
                        active={activePage === id}
                        droppedImage={droppedImage}
                        onDroppedImageConsumed={onDroppedImageConsumed}
                        databaseNavigationVersion={databaseNavigationVersion}
                    />
                </section>
            ))}
        </div>
    );
}
