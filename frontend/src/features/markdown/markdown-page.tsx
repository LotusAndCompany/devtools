import { toolPage, toolbarRow, twoColumn, toolCard, codeArea } from "@/shared/layout-classes";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Effect } from "effect";
import { Button } from "@/shared/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/shared/components/ui/card";
import { Checkbox } from "@/shared/components/ui/checkbox";
import { FormField } from "@/shared/components/form-field";
import { Field, FieldLabel } from "@/shared/components/ui/field";
import { Textarea } from "@/shared/components/ui/textarea";
import { toast } from "@/shared/components/ui/toast";
import { runUiEffect } from "@/shared/effect";
import {
    applyMarkdownPreviewTheme,
    watchMarkdownPreviewTheme,
} from "@/shared/markdown-preview-theme";
import { Heading, OutputMessage, text, useOperation } from "@/shared/tool-page";
import type { ToolPageProps } from "@/shared/types";

export function MarkdownPage({ locale, run }: ToolPageProps) {
    const { busy, error, execute, setError } = useOperation(run);
    const [markdown, setMarkdown] = useState("# Markdown\n\nWrite here to preview.");
    const [preview, setPreview] = useState("");
    const [syncScroll, setSyncScroll] = useState(true);
    const editorRef = useRef<HTMLTextAreaElement>(null);
    const previewRef = useRef<HTMLIFrameElement>(null);
    const previewScrollCleanup = useRef<(() => void) | null>(null);
    useEffect(() => {
        const timer = window.setTimeout(() => {
            runUiEffect(
                run("renderMarkdown", { markdown }).pipe(
                    Effect.tap((result) =>
                        Effect.sync(() => {
                            setPreview(result.html);
                            setError("");
                        }),
                    ),
                    Effect.catch((reason) =>
                        Effect.sync(() =>
                            setError(reason instanceof Error ? reason.message : String(reason)),
                        ),
                    ),
                ),
            );
        }, 180);
        return () => window.clearTimeout(timer);
    }, [markdown, run, setError]);
    const open = () =>
        Effect.gen(function* () {
            const result = yield* execute("openTextFile", { fileType: "markdown" });
            if (result) yield* Effect.sync(() => setMarkdown(result.text));
        });
    const save = (html = false) => {
        const action = html
            ? execute("exportMarkdownHtml", { markdown })
            : execute("saveTextFile", {
                  text: markdown,
                  fileType: "markdown",
                  suggestedName: "document.md",
              });
        return action.pipe(
            Effect.tap((result) =>
                Effect.sync(() => {
                    if (result)
                        toast.add({
                            title: text(
                                locale,
                                `Saved ${result.fileName}.`,
                                `${result.fileName}を保存しました。`,
                            ),
                            type: "success",
                        });
                }),
            ),
        );
    };
    const previewDocument = useMemo(() => {
        if (!preview) return "";
        const policy = `<meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src data:; style-src 'unsafe-inline'; font-src data:; base-uri 'none'; form-action 'none'">`;
        return preview.replace("<head>", `<head>${policy}`);
    }, [preview]);
    const syncEditorToPreview = useCallback(() => {
        if (!syncScroll) return;
        const editor = editorRef.current;
        const scroller = previewRef.current?.contentDocument?.scrollingElement;
        if (!editor || !scroller) return;
        const editorRange = editor.scrollHeight - editor.clientHeight;
        const previewRange = scroller.scrollHeight - scroller.clientHeight;
        if (editorRange > 0 && previewRange > 0) {
            scroller.scrollTop = (editor.scrollTop / editorRange) * previewRange;
        }
    }, [syncScroll]);
    const applyPreviewTheme = useCallback(() => applyMarkdownPreviewTheme(previewRef.current), []);
    const attachPreviewScroll = useCallback(() => {
        previewScrollCleanup.current?.();
        previewScrollCleanup.current = null;
        applyPreviewTheme();
        if (!syncScroll) return;
        const iframeDocument = previewRef.current?.contentDocument;
        const editor = editorRef.current;
        const scroller = iframeDocument?.scrollingElement;
        if (!iframeDocument || !editor || !scroller) return;
        const onScroll = () => {
            const editorRange = editor.scrollHeight - editor.clientHeight;
            const previewRange = scroller.scrollHeight - scroller.clientHeight;
            if (editorRange > 0 && previewRange > 0) {
                editor.scrollTop = (scroller.scrollTop / previewRange) * editorRange;
            }
        };
        iframeDocument.addEventListener("scroll", onScroll, { passive: true });
        previewScrollCleanup.current = () => iframeDocument.removeEventListener("scroll", onScroll);
    }, [applyPreviewTheme, syncScroll]);
    useEffect(() => {
        attachPreviewScroll();
        return () => previewScrollCleanup.current?.();
    }, [attachPreviewScroll]);
    useEffect(() => watchMarkdownPreviewTheme(applyPreviewTheme), [applyPreviewTheme]);
    return (
        <div className={toolPage}>
            <Heading title={text(locale, "Markdown Preview", "Markdownプレビュー")} />
            <div className={toolbarRow}>
                <Button variant="outline" onClick={() => runUiEffect(open())} disabled={busy}>
                    {text(locale, "Open", "開く")}
                </Button>
                <Button variant="outline" onClick={() => runUiEffect(save())} disabled={busy}>
                    {text(locale, "Save", "保存")}
                </Button>
                <Button variant="outline" onClick={() => runUiEffect(save(true))} disabled={busy}>
                    {text(locale, "Export HTML", "HTMLを出力")}
                </Button>
                <Field
                    orientation="horizontal"
                    className="w-auto flex-row items-center gap-(--space-8) text-muted-foreground text-(length:--font-size-caption)"
                >
                    <Checkbox
                        id="markdown-sync-scroll"
                        checked={syncScroll}
                        onCheckedChange={setSyncScroll}
                    />
                    <FieldLabel htmlFor="markdown-sync-scroll" className="font-normal">
                        {text(locale, "Sync scroll", "スクロールを同期")}
                    </FieldLabel>
                </Field>
            </div>
            <div className={[twoColumn, "min-h-[420px]"].join(" ")}>
                <Card
                    className={[
                        toolCard,
                        "flex min-w-0 flex-col [&_[data-slot=field]]:flex-1 [&_.code-area]:flex-1 [&_.code-area]:min-h-[330px]",
                    ].join(" ")}
                >
                    <CardContent className="flex flex-1 min-h-0 flex-col">
                        <FormField label={text(locale, "Editor", "エディター")}>
                            <Textarea
                                ref={editorRef}
                                className={codeArea}
                                value={markdown}
                                onChange={(event) => setMarkdown(event.target.value)}
                                onScroll={syncEditorToPreview}
                                rows={20}
                                spellCheck={false}
                            />
                        </FormField>
                    </CardContent>
                </Card>
                <Card
                    className={[toolCard, "flex min-h-[350px] flex-col gap-(--space-8)"].join(" ")}
                >
                    <CardHeader>
                        <CardTitle>{text(locale, "Preview", "プレビュー")}</CardTitle>
                    </CardHeader>
                    <CardContent className="flex flex-1 min-h-0 flex-col">
                        <iframe
                            ref={previewRef}
                            className="min-h-[330px] w-full flex-1 rounded-(--radius-control) border border-border bg-card"
                            title={text(locale, "Markdown preview", "Markdownプレビュー")}
                            sandbox="allow-same-origin"
                            referrerPolicy="no-referrer"
                            srcDoc={previewDocument}
                            onLoad={attachPreviewScroll}
                        />
                    </CardContent>
                </Card>
            </div>
            <OutputMessage locale={locale} error={error} onDismiss={() => setError("")} />
        </div>
    );
}
