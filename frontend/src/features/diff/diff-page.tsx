import { cn } from "@/shared/lib/utils";
import { toolPage, toolCard } from "@/shared/layout-classes";
import { useEffect, useState } from "react";
import { Effect } from "effect";
import { Card, CardContent, CardHeader, CardTitle } from "@/shared/components/ui/card";
import { FormField } from "@/shared/components/form-field";
import { SelectControl } from "@/shared/components/select-control";
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "@/shared/components/ui/table";
import { forkUiEffect } from "@/shared/effect";
import type { OperationOutput } from "@/shared/bridge/types";
import { Area, Heading, OutputMessage, text, useOperation } from "@/shared/tool-page";
import type { ToolPageProps } from "@/shared/types";

const diffCode =
    "block min-h-[27px] wrap-anywhere px-(--space-8) py-(--space-4) font-(family-name:--font-family-mono) text-(length:--font-size-caption) leading-(--line-height-code)";
const diffRow =
    "border-b border-border last:border-b-0 [&_td]:align-top [&_td+td]:border-l [&_td+td]:border-border";
const diffTable =
    "overflow-auto border border-border rounded-(--radius-surface) bg-card [&_table]:w-full [&_table]:border-collapse [&_table]:table-fixed [&_th]:px-(--space-8) [&_th]:py-(--space-4) [&_th]:border-b [&_th]:border-border [&_th]:text-muted-foreground [&_th]:text-(length:--font-size-caption) [&_th]:font-semibold [&_th]:text-left [&_th+th]:border-l [&_th+th]:border-border";

export function DiffPage({ locale, run }: ToolPageProps) {
    const { error, setError } = useOperation(run);
    const [left, setLeft] = useState("");
    const [right, setRight] = useState("");
    const [rows, setRows] = useState<OperationOutput<"compareText">["rows"]>([]);
    const [mode, setMode] = useState("inline");
    useEffect(() => {
        let interrupt: (() => void) | undefined;
        const timer = window.setTimeout(() => {
            interrupt = forkUiEffect(
                run("compareText", { left, right }).pipe(
                    Effect.tap((result) =>
                        Effect.sync(() => {
                            setRows(result.rows);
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
        }, 150);
        return () => {
            window.clearTimeout(timer);
            interrupt?.();
        };
    }, [left, right, run, setError]);
    return (
        <div className={toolPage}>
            <Heading title={text(locale, "Text Diff", "テキスト差分")} />
            <div className="flex flex-col gap-(--space-12)">
                <div className="grid grid-cols-2 gap-(--space-12) [&_.code-area]:min-h-[220px] max-[820px]:grid-cols-[minmax(0,_1fr)]">
                    <Card className={toolCard}>
                        <CardContent>
                            <Area
                                label={text(locale, "Original", "変更前")}
                                value={left}
                                onChange={setLeft}
                            />
                        </CardContent>
                    </Card>
                    <Card className={toolCard}>
                        <CardContent>
                            <Area
                                label={text(locale, "Modified", "変更後")}
                                value={right}
                                onChange={setRight}
                            />
                        </CardContent>
                    </Card>
                </div>
                <Card role="region" className={toolCard}>
                    <CardHeader className="flex items-center justify-between gap-(--space-12) mb-(--space-8)">
                        <CardTitle>{text(locale, "Diff", "差分")}</CardTitle>
                        <FormField
                            label={text(locale, "View", "表示")}
                            className="flex-[0_0_170px]"
                            nativeLabel={false}
                        >
                            <SelectControl
                                className="w-auto min-w-[120px]"
                                value={mode}
                                onValueChange={setMode}
                                options={[
                                    {
                                        value: "inline",
                                        label: text(locale, "Inline", "インライン"),
                                    },
                                    {
                                        value: "side-by-side",
                                        label: text(locale, "Side-by-side", "左右に並べる"),
                                    },
                                ]}
                            />
                        </FormField>
                    </CardHeader>
                    <CardContent>
                        {mode === "inline" ? (
                            <div className="overflow-auto rounded-(--radius-surface) border border-border bg-card">
                                {rows.map((row, index) => {
                                    const leftText = row.left;
                                    const rightText = row.right;
                                    if (row.leftChanged && row.rightChanged) {
                                        return (
                                            <div className={diffRow} key={index}>
                                                <code
                                                    className={cn(diffCode, "bg-(--diff-removed)")}
                                                >
                                                    − {leftText}
                                                </code>
                                                <code className={cn(diffCode, "bg-(--diff-added)")}>
                                                    + {rightText}
                                                </code>
                                            </div>
                                        );
                                    }
                                    const changed = Boolean(row.leftChanged || row.rightChanged);
                                    return (
                                        <div className={diffRow} key={index}>
                                            <code
                                                className={cn(
                                                    diffCode,
                                                    changed && "bg-(--diff-added)",
                                                )}
                                            >
                                                {changed ? "+ " : "  "}
                                                {rightText || leftText}
                                            </code>
                                        </div>
                                    );
                                })}
                            </div>
                        ) : (
                            <div className={diffTable}>
                                <Table aria-label={text(locale, "Diff result", "差分結果")}>
                                    <TableHeader>
                                        <TableRow>
                                            <TableHead scope="col">
                                                {text(locale, "Original", "変更前")}
                                            </TableHead>
                                            <TableHead scope="col">
                                                {text(locale, "Modified", "変更後")}
                                            </TableHead>
                                        </TableRow>
                                    </TableHeader>
                                    <TableBody>
                                        {rows.map((row, index) => (
                                            <TableRow className={diffRow} key={index}>
                                                <TableCell>
                                                    <code
                                                        className={cn(
                                                            diffCode,
                                                            row.leftChanged &&
                                                                "bg-(--diff-removed)",
                                                        )}
                                                    >
                                                        {row.left}
                                                    </code>
                                                </TableCell>
                                                <TableCell>
                                                    <code
                                                        className={cn(
                                                            diffCode,
                                                            row.rightChanged && "bg-(--diff-added)",
                                                        )}
                                                    >
                                                        {row.right}
                                                    </code>
                                                </TableCell>
                                            </TableRow>
                                        ))}
                                    </TableBody>
                                </Table>
                            </div>
                        )}
                    </CardContent>
                </Card>
            </div>
            <OutputMessage locale={locale} error={error} onDismiss={() => setError("")} />
        </div>
    );
}
