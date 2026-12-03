import { Menu } from "lucide-react";
import { SidebarTrigger } from "@/shared/components/ui/sidebar";
import { titleFor, type PageId } from "./tool-registry";
import type { Locale } from "@/shared/types";

type TopbarProps = {
    locale: Locale;
    activePage: PageId;
};

export function Topbar({ locale, activePage }: TopbarProps) {
    return (
        <header
            data-slot="app-topbar"
            className="flex items-center gap-(--space-12) min-h-(--app-topbar-height) px-(--space-16) py-(--space-8) border-b border-border bg-(--tab-bar)"
        >
            <SidebarTrigger
                aria-label={locale === "ja" ? "サイドバーの表示切替" : "Toggle sidebar"}
                title={locale === "ja" ? "サイドバーの表示切替" : "Toggle sidebar"}
            >
                <Menu aria-hidden="true" />
            </SidebarTrigger>
            <div
                data-slot="app-topbar-title"
                className="flex-1 text-(length:--font-size-control) font-semibold"
            >
                {titleFor(activePage, locale)}
            </div>
        </header>
    );
}
