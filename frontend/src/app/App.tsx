import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { AboutDialog } from "@/features/about";
import { SettingsDialog } from "@/features/settings";
import { FeedbackAlert } from "@/shared/components/feedback-alert";
import { Toaster } from "@/shared/components/ui/toast";
import { AppShell } from "./app-shell";
import { ToolStage } from "./tool-stage";
import { pageForToolId, tools, type PageId } from "./tool-registry";
import { useDroppedImage, useNativeBridge } from "./use-native-bridge";
import { openExternalUrl, setNativeTheme, showMainWindow } from "@/platform/tauri/bridge";
import type { OperationOutput } from "@/shared/bridge/types";
import { text } from "@/shared/tool-page";
import type { Locale } from "@/shared/types";

function App() {
    const [locale, setLocale] = useState<Locale>(
        navigator.language.toLowerCase().startsWith("ja") ? "ja" : "en",
    );
    const [activePage, setActivePage] = useState<PageId>("welcome");
    const [legacySettingsImportFailed, setLegacySettingsImportFailed] = useState(false);
    const [aboutOpen, setAboutOpen] = useState(false);
    const [settingsOpen, setSettingsOpen] = useState(false);
    const [databaseNavigationVersion, setDatabaseNavigationVersion] = useState(0);
    const [sidebarOpen, setSidebarOpen] = useState(true);
    const [theme, setTheme] = useState<"system" | "light" | "dark">("system");
    const mainWindowShown = useRef(false);

    const openPage = useCallback((page: PageId) => setActivePage(page), []);
    const onNavigate = useCallback(
        (route: string) => {
            if (route === "about") {
                setAboutOpen(true);
                return;
            }
            if (route === "settings") {
                setSettingsOpen(true);
                return;
            }
            if (route === "welcome") {
                openPage("welcome");
                return;
            }
            const tool = tools.find((item) => item.id === route);
            if (!tool) return;
            if (tool.id === "db") setDatabaseNavigationVersion((version) => version + 1);
            openPage(tool.id);
        },
        [openPage],
    );
    const onStartupSettings = useCallback(
        (settings: Partial<OperationOutput<"getSettings">>) => {
            if (settings.legacySettingsImportFailed) setLegacySettingsImportFailed(true);
            if (settings.language === "ja_JP") setLocale("ja");
            else if (settings.language === "en") setLocale("en");
            if (
                settings.theme === "light" ||
                settings.theme === "dark" ||
                settings.theme === "system"
            ) {
                setTheme(settings.theme);
            }
            if (typeof settings.showSidebarOnStartup === "boolean") {
                setSidebarOpen(settings.showSidebarOnStartup);
            }
            if (settings.showLastToolOnStartup && typeof settings.lastUsedTool === "number") {
                const page = pageForToolId(settings.lastUsedTool);
                if (page) onNavigate(page);
            }
        },
        [onNavigate],
    );
    const [droppedImage, acceptDroppedImage, clearDroppedImage] = useDroppedImage(openPage);
    const { run, startupReady } = useNativeBridge({
        locale,
        activePage,
        onNavigate,
        onDroppedImage: acceptDroppedImage,
        onStartupSettings,
    });

    useEffect(() => {
        document.documentElement.lang = locale === "ja" ? "ja" : "en";
    }, [locale]);
    useLayoutEffect(() => {
        const root = document.documentElement;
        const preference = window.matchMedia("(prefers-color-scheme: dark)");
        const apply = () => {
            const appearance = theme === "system" ? (preference.matches ? "dark" : "light") : theme;
            root.classList.toggle("dark", appearance === "dark");
        };
        apply();
        if (theme !== "system") return;
        preference.addEventListener("change", apply);
        return () => preference.removeEventListener("change", apply);
    }, [theme]);
    useEffect(() => {
        if (startupReady) {
            const update = mainWindowShown.current
                ? setNativeTheme(theme)
                : showMainWindow(theme).then(() => {
                      mainWindowShown.current = true;
                  });
            void update.catch(() => {});
            return;
        }
        // shortcut: reveal with the system theme if startup settings stall; remove when startup settings has a bounded timeout.
        const startupFallback = window.setTimeout(
            () =>
                void showMainWindow(theme)
                    .then(() => {
                        mainWindowShown.current = true;
                    })
                    .catch(() => {}),
            3000,
        );
        return () => window.clearTimeout(startupFallback);
    }, [startupReady, theme]);

    return (
        <>
            <AppShell
                locale={locale}
                activePage={activePage}
                sidebarOpen={sidebarOpen}
                settingsOpen={settingsOpen}
                onNavigate={openPage}
                onOpenSettings={() => setSettingsOpen(true)}
                onOpenAbout={() => setAboutOpen(true)}
                onSidebarOpenChange={setSidebarOpen}
            >
                {legacySettingsImportFailed && (
                    <div className="px-(--space-24)">
                        <FeedbackAlert
                            title={text(
                                locale,
                                "Could not import legacy settings",
                                "旧版の設定を読み込めませんでした",
                            )}
                            description={text(
                                locale,
                                "Petal opened with its current settings. The original settings file is still available.",
                                "現在の設定でPetalを起動しました。旧版の設定ファイルはそのまま残っています。",
                            )}
                            onDismiss={() => setLegacySettingsImportFailed(false)}
                            dismissLabel={text(locale, "Dismiss", "閉じる")}
                        />
                    </div>
                )}
                <ToolStage
                    activePage={activePage}
                    locale={locale}
                    run={run}
                    databaseNavigationVersion={databaseNavigationVersion}
                    droppedImage={droppedImage}
                    onDroppedImageConsumed={clearDroppedImage}
                    onNavigate={openPage}
                />
            </AppShell>
            <AboutDialog
                open={aboutOpen}
                onOpenChange={setAboutOpen}
                locale={locale}
                run={run}
                openExternalUrl={openExternalUrl}
            />
            <SettingsDialog
                open={settingsOpen}
                onOpenChange={setSettingsOpen}
                locale={locale}
                run={run}
                onLocaleChange={setLocale}
                onThemeChange={setTheme}
            />
            <Toaster closeLabel={locale === "ja" ? "通知を閉じる" : "Dismiss notification"} />
        </>
    );
}

export default App;
