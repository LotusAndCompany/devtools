import { useCallback, useEffect, useRef, useState } from "react";
import { House, Info, Search, Settings } from "lucide-react";
import { InputGroup, InputGroupAddon, InputGroupInput } from "@/shared/components/ui/input-group";
import {
    Sidebar as SidebarPrimitive,
    SidebarContent,
    SidebarFooter,
    SidebarGroup,
    SidebarGroupContent,
    SidebarGroupLabel,
    SidebarHeader,
    SidebarMenu,
    SidebarMenuButton,
    SidebarMenuItem,
    SidebarSeparator,
    useSidebar,
} from "@/shared/components/ui/sidebar";
import { devToolsLogoUrl } from "@/shared/lib/resources";
import { tools, iconFor, type PageId } from "./tool-registry";
import type { Locale } from "@/shared/types";

type SidebarProps = {
    locale: Locale;
    activePage: PageId;
    settingsOpen: boolean;
    onNavigate: (page: PageId) => void;
    onOpenSettings: () => void;
    onOpenAbout: () => void;
};

export function Sidebar({
    locale,
    activePage,
    settingsOpen,
    onNavigate,
    onOpenSettings,
    onOpenAbout,
}: SidebarProps) {
    const [search, setSearch] = useState("");
    const searchRef = useRef<HTMLInputElement>(null);
    const focusSearchAfterExpand = useRef(false);
    const { isMobile, open, setOpen } = useSidebar();

    const focusSearch = useCallback(() => {
        if (!isMobile && !open) {
            focusSearchAfterExpand.current = true;
            setOpen(true);
            return;
        }
        searchRef.current?.focus();
    }, [isMobile, open, setOpen]);

    useEffect(() => {
        if (open && focusSearchAfterExpand.current) {
            searchRef.current?.focus();
            focusSearchAfterExpand.current = false;
        }
    }, [open]);

    useEffect(() => {
        const onKeyDown = (event: KeyboardEvent) => {
            const command = event.metaKey || event.ctrlKey;
            const target = event.target as HTMLElement | null;
            const editing =
                target?.matches("input, textarea, select, [contenteditable='true']") ?? false;
            if (command && event.key.toLowerCase() === "k") {
                event.preventDefault();
                focusSearch();
            } else if (!editing && event.key === "Escape") {
                setSearch("");
                searchRef.current?.blur();
            }
        };
        window.addEventListener("keydown", onKeyDown);
        return () => window.removeEventListener("keydown", onKeyDown);
    }, [focusSearch]);

    const searchLabel = locale === "ja" ? "ツールを検索" : "Search tools";
    const homeLabel = locale === "ja" ? "ホーム" : "Home";
    const settingsLabel = locale === "ja" ? "設定" : "Settings";
    const aboutLabel = locale === "ja" ? "このアプリについて" : "About";

    const query = search.trim().toLowerCase();
    const filteredTools = tools.filter(
        (tool) =>
            !query ||
            `${tool.en} ${tool.ja} ${tool.detailEn} ${tool.detailJa}`.toLowerCase().includes(query),
    );

    return (
        <SidebarPrimitive collapsible="icon" className="app-sidebar-panel">
            <SidebarHeader className="px-(--space-12) pt-(--space-20) pb-(--space-12) gap-(--space-12) group-data-[collapsible=icon]:items-center group-data-[collapsible=icon]:p-(--space-8)">
                <div
                    data-slot="brand-row"
                    className="flex items-center gap-(--space-12) px-(--space-8) pt-(--space-2) pb-(--space-12) [&_strong]:block [&_strong]:text-(length:--font-size-section-title) [&_strong]:font-semibold group-data-[collapsible=icon]:justify-center group-data-[collapsible=icon]:p-0 group-data-[collapsible=icon]:[&_strong]:hidden"
                >
                    <img
                        data-slot="brand-logo"
                        className="size-(--brand-logo-size) flex-none object-contain"
                        src={devToolsLogoUrl}
                        alt=""
                    />
                    <strong>DevTools</strong>
                </div>
                <InputGroup
                    className="h-(--control-height) rounded-(--radius-popup) bg-card text-muted-foreground [&_[data-slot=input-group-control]]:text-(length:--font-size-label) group-data-[collapsible=icon]:hidden"
                    aria-label={searchLabel}
                >
                    <InputGroupAddon aria-hidden="true">
                        <Search />
                    </InputGroupAddon>
                    <InputGroupInput
                        ref={searchRef}
                        value={search}
                        onChange={(event) => setSearch(event.target.value)}
                        placeholder={searchLabel}
                        aria-label={searchLabel}
                    />
                </InputGroup>
                <SidebarMenu className="hidden group-data-[collapsible=icon]:flex">
                    <SidebarMenuItem>
                        <SidebarMenuButton
                            aria-label={searchLabel}
                            tooltip={searchLabel}
                            onClick={focusSearch}
                        >
                            <Search aria-hidden="true" />
                        </SidebarMenuButton>
                    </SidebarMenuItem>
                </SidebarMenu>
            </SidebarHeader>
            <SidebarContent>
                <nav className="min-h-0" aria-label={locale === "ja" ? "ツール" : "Tools"}>
                    <SidebarGroup>
                        <SidebarGroupContent>
                            <SidebarMenu className="[&_[data-slot=sidebar-menu-button]]:min-h-(--sidebar-nav-item-height) [&_[data-slot=sidebar-menu-button]]:text-(length:--font-size-label) group-data-[collapsible=icon]:[&_[data-slot=sidebar-menu-button]]:min-h-[32px]">
                                <SidebarMenuItem>
                                    <SidebarMenuButton
                                        isActive={activePage === "welcome"}
                                        tooltip={homeLabel}
                                        onClick={() => onNavigate("welcome")}
                                    >
                                        <House aria-hidden="true" />
                                        <span>{homeLabel}</span>
                                    </SidebarMenuButton>
                                </SidebarMenuItem>
                            </SidebarMenu>
                        </SidebarGroupContent>
                    </SidebarGroup>
                    <SidebarGroup>
                        <SidebarGroupLabel>
                            {locale === "ja" ? "ツール" : "Tools"}
                        </SidebarGroupLabel>
                        <SidebarGroupContent>
                            <SidebarMenu className="[&_[data-slot=sidebar-menu-button]]:min-h-(--sidebar-nav-item-height) [&_[data-slot=sidebar-menu-button]]:text-(length:--font-size-label) group-data-[collapsible=icon]:[&_[data-slot=sidebar-menu-button]]:min-h-[32px]">
                                {filteredTools.map((tool) => {
                                    const ToolIcon = iconFor(tool.id);
                                    const toolLabel = locale === "ja" ? tool.ja : tool.en;
                                    return (
                                        <SidebarMenuItem key={tool.id}>
                                            <SidebarMenuButton
                                                isActive={activePage === tool.id}
                                                tooltip={toolLabel}
                                                onClick={() => onNavigate(tool.id)}
                                            >
                                                <ToolIcon aria-hidden="true" />
                                                <span>{toolLabel}</span>
                                            </SidebarMenuButton>
                                        </SidebarMenuItem>
                                    );
                                })}
                            </SidebarMenu>
                        </SidebarGroupContent>
                    </SidebarGroup>
                </nav>
            </SidebarContent>
            <SidebarFooter className="gap-(--space-4) px-(--space-12) pt-(--space-8) pb-(--space-12) group-data-[collapsible=icon]:pr-0 group-data-[collapsible=icon]:pl-0">
                <SidebarSeparator />
                <SidebarGroup>
                    <SidebarGroupContent>
                        <SidebarMenu className="[&_[data-slot=sidebar-menu-button]]:min-h-(--sidebar-nav-item-height) [&_[data-slot=sidebar-menu-button]]:text-(length:--font-size-label) group-data-[collapsible=icon]:[&_[data-slot=sidebar-menu-button]]:min-h-[32px]">
                            <SidebarMenuItem>
                                <SidebarMenuButton
                                    isActive={settingsOpen}
                                    aria-haspopup="dialog"
                                    tooltip={settingsLabel}
                                    onClick={onOpenSettings}
                                >
                                    <Settings aria-hidden="true" />
                                    <span>{settingsLabel}</span>
                                </SidebarMenuButton>
                            </SidebarMenuItem>
                            <SidebarMenuItem>
                                <SidebarMenuButton tooltip={aboutLabel} onClick={onOpenAbout}>
                                    <Info aria-hidden="true" />
                                    <span>{aboutLabel}</span>
                                </SidebarMenuButton>
                            </SidebarMenuItem>
                        </SidebarMenu>
                    </SidebarGroupContent>
                </SidebarGroup>
            </SidebarFooter>
        </SidebarPrimitive>
    );
}
