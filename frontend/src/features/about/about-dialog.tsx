import { markdownPreviewClasses } from "@/shared/markdown-preview";
import { cn } from "@/shared/lib/utils";
import { useCallback, useEffect, useState, type MouseEvent } from "react";
import { Effect } from "effect";
import { Button, buttonVariants } from "@/shared/components/ui/button";
import { FeedbackAlert } from "@/shared/components/feedback-alert";
import { toast } from "@/shared/components/ui/toast";
import {
    Dialog,
    DialogClose,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from "@/shared/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/shared/components/ui/tabs";
import { type AboutInfo, type OperationRunner } from "@/shared/bridge/types";
import { forkUiEffect, runUiEffect } from "@/shared/effect";
import { petalLogoUrl } from "@/shared/lib/resources";
import { type Locale } from "@/shared/types";
import { text } from "@/shared/tool-page";
import { licenseTextOrFallback } from "./license";

export function AboutDialog({
    open,
    onOpenChange,
    locale,
    run,
    openExternalUrl,
}: {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    locale: Locale;
    run: OperationRunner;
    openExternalUrl: (url: string) => Promise<void>;
}) {
    const [info, setInfo] = useState<AboutInfo | null>(null);
    const [error, setError] = useState("");
    const [licenseHtml, setLicenseHtml] = useState("");

    useEffect(() => {
        if (!open) return;
        const load = run("getAboutInfo", {}).pipe(
            Effect.tap((result) =>
                Effect.sync(() => {
                    setInfo(result as AboutInfo);
                    setError("");
                }),
            ),
            Effect.flatMap((result) =>
                run("renderMarkdown", { markdown: result.licenseText }).pipe(
                    Effect.tap((rendered) =>
                        Effect.sync(() => {
                            setLicenseHtml(
                                new DOMParser().parseFromString(rendered.html, "text/html").body
                                    .innerHTML,
                            );
                        }),
                    ),
                ),
            ),
            Effect.catch((reason) =>
                Effect.sync(() => {
                    setError(reason instanceof Error ? reason.message : String(reason));
                }),
            ),
        );
        return forkUiEffect(load);
    }, [open, run]);

    const openLink = useCallback(
        (event: MouseEvent<HTMLElement>) => {
            const href = (event.target as Element | null)
                ?.closest?.("a[href]")
                ?.getAttribute("href");
            if (!href || href.startsWith("#")) return;

            event.preventDefault();

            let url: URL;
            try {
                url = new URL(href, window.location.href);
            } catch {
                return;
            }
            if (url.protocol !== "https:") return;

            setError("");
            void openExternalUrl(url.href).catch((reason) => {
                setError(reason instanceof Error ? reason.message : String(reason));
            });
        },
        [openExternalUrl],
    );

    const copy = () => {
        if (!info) return;
        const summary = [
            `Petal ${info.appVersion}`,
            `Revision: ${info.revision}`,
            `Build Environment: ${info.buildEnvironment}`,
            `Runtime: ${info.runtime}`,
            info.copyright,
        ].join("\n");
        setError("");
        runUiEffect(
            run("copyToClipboard", { text: summary }).pipe(
                Effect.tap(() =>
                    Effect.sync(() =>
                        toast.add({
                            title: locale === "ja" ? "コピーしました。" : "Copied.",
                            type: "success",
                        }),
                    ),
                ),
                Effect.catch((reason) =>
                    Effect.sync(() =>
                        setError(reason instanceof Error ? reason.message : String(reason)),
                    ),
                ),
            ),
        );
    };
    const metadata: Array<[string, string]> = info
        ? [
              [locale === "ja" ? "バージョン" : "Application Version", info.appVersion],
              [locale === "ja" ? "リビジョン" : "Revision", info.revision],
              [locale === "ja" ? "ビルド環境" : "Build Environment", info.buildEnvironment],
              [locale === "ja" ? "実行基盤" : "Runtime", info.runtime],
              [locale === "ja" ? "著作権" : "Copyright", info.copyright],
          ]
        : [];

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent
                className="max-h-[min(760px,calc(100vh-40px))] overflow-y-auto sm:max-w-[648px]"
                showCloseButton={false}
            >
                <DialogHeader>
                    <DialogTitle>{locale === "ja" ? "Petalについて" : "About Petal"}</DialogTitle>
                    <DialogDescription className="sr-only">
                        {locale === "ja"
                            ? "Petalのアプリケーション情報とライセンス"
                            : "Petal application information and license"}
                    </DialogDescription>
                </DialogHeader>
                <Tabs defaultValue="about">
                    <TabsList variant="line">
                        <TabsTrigger value="about">
                            {locale === "ja" ? "概要" : "About"}
                        </TabsTrigger>
                        <TabsTrigger value="license">
                            {locale === "ja" ? "ライセンス" : "License"}
                        </TabsTrigger>
                    </TabsList>
                    <TabsContent value="about" className="min-h-[250px] p-(--space-16)">
                        <div className="flex items-center justify-center gap-(--space-12) mx-0 mt-(--space-4) mb-(--space-20) text-(length:--font-size-emphasis) [&_img]:size-[42px] [&_img]:object-contain">
                            <img src={petalLogoUrl} alt="" />
                            <strong>Petal</strong>
                        </div>
                        {error && (
                            <FeedbackAlert
                                title={
                                    locale === "ja" ? "アプリ情報エラー" : "About information error"
                                }
                                description={error}
                            />
                        )}
                        <dl className="grid grid-cols-[max-content_minmax(0,_1fr)] gap-y-(--space-8) gap-x-(--space-16) m-0 text-(length:--font-size-caption) [&>div]:contents [&_dt]:text-muted-foreground [&_dt]:text-right [&_dd]:min-w-0 [&_dd]:m-0 [&_dd]:wrap-anywhere">
                            {metadata.map(([label, value]) => (
                                <div key={label}>
                                    <dt>{label}</dt>
                                    <dd>{value}</dd>
                                </div>
                            ))}
                        </dl>
                        <div className="flex items-center justify-end gap-(--space-12) mt-(--space-12)">
                            <a
                                className={cn(buttonVariants({ variant: "link" }), "mr-auto")}
                                href="https://lotusandcompany.github.io/petal/privacy/"
                                onClick={openLink}
                            >
                                {text(locale, "Privacy Policy", "プライバシーポリシー")}
                            </a>
                            <Button variant="outline" onClick={copy} disabled={!info}>
                                {locale === "ja" ? "コピー" : "Copy"}
                            </Button>
                        </div>
                    </TabsContent>
                    <TabsContent value="license" className="min-h-[250px] p-(--space-16)">
                        {error && (
                            <FeedbackAlert
                                title={
                                    locale === "ja"
                                        ? "ライセンス表示エラー"
                                        : "License display error"
                                }
                                description={error}
                            />
                        )}
                        <div
                            className="w-full h-[clamp(240px,_55vh,_560px)] overflow-y-auto overscroll-contain bg-card"
                            role="region"
                            aria-label={locale === "ja" ? "ライセンス情報" : "License information"}
                            tabIndex={0}
                        >
                            {licenseHtml ? (
                                <div
                                    className={cn(
                                        markdownPreviewClasses.join(" "),
                                        "[&_pre]:whitespace-pre-wrap [&_table]:w-full",
                                    )}
                                    onClick={openLink}
                                    dangerouslySetInnerHTML={{ __html: licenseHtml }}
                                />
                            ) : (
                                <p
                                    className="m-0 p-(--space-12) text-muted-foreground"
                                    role="status"
                                >
                                    {error
                                        ? licenseTextOrFallback("", locale)
                                        : locale === "ja"
                                          ? "ライセンスを読み込み中…"
                                          : "Loading license…"}
                                </p>
                            )}
                        </div>
                    </TabsContent>
                </Tabs>
                <DialogFooter>
                    <DialogClose render={<Button variant="outline" />}>
                        {locale === "ja" ? "OK" : "OK"}
                    </DialogClose>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}
