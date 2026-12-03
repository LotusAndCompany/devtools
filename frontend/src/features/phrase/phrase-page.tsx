import { toolPage } from "@/shared/layout-classes";
import { useEffect, useState, type KeyboardEvent } from "react";
import { Effect } from "effect";
import { PhraseConfirmationDialogs } from "./phrase-confirmation-dialogs";
import { PhraseEditor } from "./phrase-editor";
import { PhraseList } from "./phrase-list";
import { toast } from "@/shared/components/ui/toast";
import { forkUiEffect, runUiEffect } from "@/shared/effect";
import type { PhraseTemplate } from "@/shared/bridge/types";
import { Heading, text, useOperation } from "@/shared/tool-page";
import type { ToolPageProps } from "@/shared/types";

export function PhrasePage({ locale, run, active }: ToolPageProps) {
    type PhraseDraft = { title: string; content: string };
    type PendingAction = { type: "new" } | { type: "select"; item: PhraseTemplate };
    const { busy, error, execute, setError } = useOperation(run);
    const [templates, setTemplates] = useState<PhraseTemplate[]>([]);
    const [filename, setFilename] = useState("");
    const [title, setTitle] = useState("");
    const [content, setContent] = useState("");
    const [savedDraft, setSavedDraft] = useState<PhraseDraft | null>(null);
    const [pendingAction, setPendingAction] = useState<PendingAction | null>(null);
    const [unsavedDialogOpen, setUnsavedDialogOpen] = useState(false);
    const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
    const hasUnsavedChanges = savedDraft
        ? title !== savedDraft.title || content !== savedDraft.content
        : Boolean(title || content);
    const refresh = () =>
        Effect.gen(function* () {
            const result = yield* execute("phraseData", { action: "list" });
            if (result && "templates" in result) {
                yield* Effect.sync(() => setTemplates(result.templates));
            }
        });
    useEffect(() => {
        return forkUiEffect(
            run("phraseData", { action: "list" }).pipe(
                Effect.tap((result) =>
                    Effect.sync(() => {
                        if ("templates" in result) setTemplates(result.templates);
                    }),
                ),
                Effect.catch(() => Effect.void),
            ),
        );
    }, [run]);
    const applyAction = (action: PendingAction) => {
        if (action.type === "new") {
            setFilename("");
            setTitle("");
            setContent("");
            setSavedDraft(null);
        } else {
            const nextFilename = action.item.filename;
            const nextDraft = {
                title: action.item.title,
                content: action.item.content,
            };
            setFilename(nextFilename);
            setTitle(nextDraft.title);
            setContent(nextDraft.content);
            setSavedDraft(nextDraft);
        }
    };
    const requestAction = (action: PendingAction) => {
        if (action.type === "select" && action.item.filename === filename) return;
        if (hasUnsavedChanges) {
            setPendingAction(action);
            setUnsavedDialogOpen(true);
            return;
        }
        applyAction(action);
    };
    const save = () =>
        Effect.gen(function* () {
            const result = yield* execute("phraseData", {
                action: "save",
                filename,
                title,
                content,
            });
            if (!result || !("filename" in result)) return false;
            const nextDraft = { title, content };
            yield* Effect.sync(() => {
                setFilename(result.filename);
                setSavedDraft(nextDraft);
                toast.add({
                    title: text(locale, "Template saved.", "定型文を保存しました。"),
                    type: "success",
                });
            });
            yield* refresh();
            return true;
        });
    const remove = () =>
        Effect.gen(function* () {
            if (!filename) return;
            const result = yield* execute("phraseData", { action: "delete", filename });
            if (result) {
                yield* Effect.sync(() => {
                    setFilename("");
                    setTitle("");
                    setContent("");
                    setSavedDraft(null);
                    toast.add({
                        title: text(locale, "Template deleted.", "定型文を削除しました。"),
                        type: "success",
                    });
                });
                yield* refresh();
            }
        });
    const copy = () =>
        execute("copyToClipboard", { text: content }).pipe(
            Effect.tap((result) =>
                Effect.sync(() => {
                    if (result?.copied) {
                        toast.add({
                            title: text(
                                locale,
                                "Copied to clipboard.",
                                "クリップボードにコピーしました。",
                            ),
                            type: "success",
                        });
                    }
                }),
            ),
        );
    const continueWithoutSaving = () => {
        if (pendingAction) applyAction(pendingAction);
        setPendingAction(null);
        setUnsavedDialogOpen(false);
    };
    const saveAndContinue = () => {
        const action = pendingAction;
        setPendingAction(null);
        setUnsavedDialogOpen(false);
        runUiEffect(
            save().pipe(
                Effect.tap((saved) => Effect.sync(() => saved && action && applyAction(action))),
            ),
        );
    };
    const requestDelete = () => {
        if (filename) setDeleteDialogOpen(true);
    };
    const confirmDelete = () => {
        setDeleteDialogOpen(false);
        runUiEffect(remove());
    };
    const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
        if (!active || !(event.metaKey || event.ctrlKey)) return;
        const key = event.key.toLowerCase();
        if (key === "s") {
            event.preventDefault();
            if (!busy) runUiEffect(save());
        } else if (key === "n") {
            event.preventDefault();
            requestAction({ type: "new" });
        } else if (key === "c" && event.shiftKey) {
            event.preventDefault();
            if (content) runUiEffect(copy());
        }
    };
    const onDeleteKey = (event: KeyboardEvent<HTMLDivElement>) => {
        const target = event.target;
        const isEditor =
            target instanceof HTMLElement &&
            (target.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName));
        if (!active || isEditor || !["Backspace", "Delete"].includes(event.key) || !filename)
            return;
        event.preventDefault();
        if (!busy) requestDelete();
    };
    return (
        <div
            className={toolPage}
            onKeyDown={(event) => {
                onKeyDown(event);
                onDeleteKey(event);
            }}
        >
            <Heading title={text(locale, "Phrase Generation", "定型文生成")} />
            <div className="grid grid-cols-[minmax(220px,_0.65fr)_minmax(0,_1.35fr)] gap-(--space-16) items-start [&>.input-card:last-child]:flex [&>.input-card:last-child]:flex-col [&>.input-card:last-child]:gap-(--space-12) [&_.code-area]:min-h-[320px] max-[650px]:grid-cols-1">
                <PhraseList
                    locale={locale}
                    templates={templates}
                    filename={filename}
                    onNew={() => requestAction({ type: "new" })}
                    onSelect={(item) => requestAction({ type: "select", item })}
                />
                <PhraseEditor
                    locale={locale}
                    title={title}
                    content={content}
                    busy={busy}
                    filename={filename}
                    error={error}
                    onTitleChange={setTitle}
                    onContentChange={setContent}
                    onSave={() => runUiEffect(save())}
                    onCopy={() => runUiEffect(copy())}
                    onDelete={requestDelete}
                    onDismissError={() => setError("")}
                />
            </div>
            <PhraseConfirmationDialogs
                locale={locale}
                title={title}
                busy={busy}
                unsavedOpen={unsavedDialogOpen}
                deleteOpen={deleteDialogOpen}
                onUnsavedOpenChange={(open) => {
                    setUnsavedDialogOpen(open);
                    if (!open) setPendingAction(null);
                }}
                onDeleteOpenChange={setDeleteDialogOpen}
                onDiscard={continueWithoutSaving}
                onSaveAndContinue={saveAndContinue}
                onConfirmDelete={confirmDelete}
            />
        </div>
    );
}
