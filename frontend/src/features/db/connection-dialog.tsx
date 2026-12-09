import { cn } from "@/shared/lib/utils";
import { useState } from "react";
import { Button } from "@/shared/components/ui/button";
import {
    Dialog,
    DialogClose,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from "@/shared/components/ui/dialog";
import { FormField } from "@/shared/components/form-field";
import { Input } from "@/shared/components/ui/input";
import {
    Item,
    ItemActions,
    ItemContent,
    ItemDescription,
    ItemGroup,
    ItemTitle,
} from "@/shared/components/ui/item";
import { SelectControl } from "@/shared/components/select-control";
import { text } from "@/shared/tool-page";
import type { DatabaseDriver } from "@/shared/bridge/types";
import type { Locale } from "@/shared/types";
import type { DatabaseHistoryEntry } from "./types";

interface DatabaseConnectionDialogProps {
    locale: Locale;
    sqliteOnly?: boolean;
    open: boolean;
    history: DatabaseHistoryEntry[];
    busy: boolean;
    connected: boolean;
    type: DatabaseDriver;
    host: string;
    database: string;
    username: string;
    password: string;
    selectedFileName: string;
    onOpenChange: (open: boolean) => void;
    onTypeChange: (value: DatabaseDriver) => void;
    onHostChange: (value: string) => void;
    onDatabaseChange: (value: string) => void;
    onUsernameChange: (value: string) => void;
    onPasswordChange: (value: string) => void;
    onConnectSaved: (index: number) => void;
    onConnect: () => void;
    onSelectFile: () => void;
    onDisconnect: () => void;
}

export function DatabaseConnectionDialog({
    locale,
    sqliteOnly,
    open,
    history,
    busy,
    connected,
    type,
    host,
    database,
    username,
    password,
    selectedFileName,
    onOpenChange,
    onTypeChange,
    onHostChange,
    onDatabaseChange,
    onUsernameChange,
    onPasswordChange,
    onConnectSaved,
    onConnect,
    onSelectFile,
    onDisconnect,
}: DatabaseConnectionDialogProps) {
    const [selectedHistoryIndex, setSelectedHistoryIndex] = useState<number | null>(null);
    const canConnect =
        !busy &&
        (type === "sqlite" ? Boolean(selectedFileName) : Boolean(host && database && username));
    const selectedHistory = history.find((item) => item.index === selectedHistoryIndex);

    return (
        <Dialog
            open={open}
            onOpenChange={(nextOpen) => {
                if (!nextOpen) setSelectedHistoryIndex(null);
                onOpenChange(nextOpen);
            }}
        >
            <DialogContent
                className="max-h-[min(760px,calc(100vh-40px))] overflow-y-auto sm:max-w-[648px]"
                showCloseButton={false}
            >
                <DialogHeader>
                    <DialogTitle>
                        {text(locale, "Database Connection Settings", "データベース接続設定")}
                    </DialogTitle>
                    <DialogDescription className="sr-only">
                        {text(locale, "Configure a database connection", "データベース接続を設定")}
                    </DialogDescription>
                </DialogHeader>
                <div className="flex flex-col gap-(--space-16)">
                    {history.length > 0 && (
                        <section className="flex flex-col gap-(--space-12)">
                            <h2>{text(locale, "Recent connections", "最近の接続")}</h2>
                            <ItemGroup className="gap-(--space-8)">
                                {history.map((item) => (
                                    <Item
                                        key={String(item.index)}
                                        variant="muted"
                                        size="sm"
                                        className="justify-between gap-(--space-8) rounded-(--radius-control)"
                                    >
                                        <ItemContent className="min-w-0">
                                            <ItemTitle className="truncate text-(length:--font-size-micro)">
                                                {String(item.displayName)}
                                            </ItemTitle>
                                            <ItemDescription className="truncate text-muted-foreground text-(length:--font-size-micro)">
                                                {String(item.host || item.database)}
                                            </ItemDescription>
                                        </ItemContent>
                                        <ItemActions>
                                            <Button
                                                variant="outline"
                                                size="sm"
                                                disabled={busy}
                                                onClick={() => {
                                                    if (item.type === "sqlite") {
                                                        setSelectedHistoryIndex(null);
                                                        onConnectSaved(Number(item.index));
                                                        return;
                                                    }
                                                    setSelectedHistoryIndex(Number(item.index));
                                                    onPasswordChange("");
                                                }}
                                            >
                                                {text(locale, "Connect", "接続")}
                                            </Button>
                                        </ItemActions>
                                    </Item>
                                ))}
                            </ItemGroup>
                            {selectedHistory && selectedHistory.type !== "sqlite" && (
                                <div
                                    role="group"
                                    aria-label={text(
                                        locale,
                                        "Saved connection password",
                                        "保存済み接続のパスワード",
                                    )}
                                    className="flex flex-col items-start gap-(--space-16)"
                                >
                                    <FormField label={text(locale, "Password", "パスワード")}>
                                        <Input
                                            type="password"
                                            autoComplete="current-password"
                                            value={password}
                                            onChange={(event) =>
                                                onPasswordChange(event.target.value)
                                            }
                                        />
                                    </FormField>
                                    <Button
                                        disabled={busy}
                                        onClick={() => onConnectSaved(selectedHistory.index)}
                                    >
                                        {text(locale, "Connect", "接続")}
                                    </Button>
                                </div>
                            )}
                        </section>
                    )}
                    <div
                        className={cn(
                            "flex flex-col items-start gap-(--space-16)",
                            history.length > 0 && "border-t border-border pt-(--space-12)",
                        )}
                    >
                        <h2>{text(locale, "New connection", "新しい接続")}</h2>
                        <FormField
                            label={text(locale, "Database type", "データベースの種類")}
                            nativeLabel={false}
                        >
                            <SelectControl
                                value={type}
                                onValueChange={onTypeChange}
                                options={[
                                    { value: "sqlite", label: "SQLite" },
                                    ...(sqliteOnly
                                        ? []
                                        : [
                                              { value: "mysql", label: "MySQL" } as const,
                                              { value: "postgres", label: "PostgreSQL" } as const,
                                          ]),
                                ]}
                            />
                        </FormField>
                        {type === "sqlite" ? (
                            <>
                                <div className="w-full wrap-anywhere rounded-sm bg-muted p-(--space-8) text-muted-foreground text-(length:--font-size-caption)">
                                    {selectedFileName ||
                                        text(locale, "No file selected", "ファイル未選択")}
                                </div>
                                <Button variant="outline" onClick={onSelectFile} disabled={busy}>
                                    {text(locale, "Choose SQLite file", "SQLiteファイルを選択")}
                                </Button>
                            </>
                        ) : (
                            <>
                                <FormField label={text(locale, "Host", "ホスト")}>
                                    <Input
                                        value={host}
                                        onChange={(event) => onHostChange(event.target.value)}
                                    />
                                </FormField>
                                <FormField label={text(locale, "Database", "データベース")}>
                                    <Input
                                        value={database}
                                        onChange={(event) => onDatabaseChange(event.target.value)}
                                    />
                                </FormField>
                                <FormField label={text(locale, "Username", "ユーザー名")}>
                                    <Input
                                        value={username}
                                        onChange={(event) => onUsernameChange(event.target.value)}
                                    />
                                </FormField>
                                <FormField label={text(locale, "Password", "パスワード")}>
                                    <Input
                                        type="password"
                                        value={password}
                                        onChange={(event) => onPasswordChange(event.target.value)}
                                    />
                                </FormField>
                            </>
                        )}
                        <div className="flex w-full flex-wrap items-center gap-(--control-gap)">
                            <Button onClick={onConnect} disabled={!canConnect}>
                                {text(locale, "Connect", "接続")}
                            </Button>
                            <Button
                                variant="outline"
                                onClick={onDisconnect}
                                disabled={!connected || busy}
                            >
                                {text(locale, "Disconnect", "切断")}
                            </Button>
                        </div>
                    </div>
                </div>
                <DialogFooter>
                    <DialogClose render={<Button variant="outline" />}>
                        {text(locale, "Close", "閉じる")}
                    </DialogClose>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}
