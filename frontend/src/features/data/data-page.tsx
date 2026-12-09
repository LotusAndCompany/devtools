import { toolPage, twoColumn, toolCard, toolbarRow } from "@/shared/layout-classes";
import { useState } from "react";
import { Effect } from "effect";
import { Button } from "@/shared/components/ui/button";
import { Card, CardContent, CardHeader } from "@/shared/components/ui/card";
import { ButtonGroup } from "@/shared/components/ui/button-group";
import { FormField } from "@/shared/components/form-field";
import { SelectControl } from "@/shared/components/select-control";
import { toast } from "@/shared/components/ui/toast";
import { runUiEffect } from "@/shared/effect";
import type { DataFormat, JsonIndentation } from "@/shared/bridge/types";
import { Area, Heading, OutputMessage, text, useOperation } from "@/shared/tool-page";
import type { ToolPageProps } from "@/shared/types";

export function DataPage({ locale, run }: ToolPageProps) {
    const { busy, error, execute, setError } = useOperation(run);
    const [input, setInput] = useState("");
    const [output, setOutput] = useState("");
    const [outputFormat, setOutputFormat] = useState<DataFormat | null>(null);
    const [format, setFormat] = useState<DataFormat>("json");
    const [indentation, setIndentation] = useState<JsonIndentation>("2");
    const convert = () =>
        Effect.gen(function* () {
            const result = yield* execute("convertData", { input, format, indentation });
            if (result) {
                yield* Effect.sync(() => {
                    setOutput(result.output);
                    setOutputFormat(format);
                });
            }
        });
    const open = () =>
        Effect.gen(function* () {
            const result = yield* execute("openTextFile", { fileType: "data" });
            if (result) yield* Effect.sync(() => setInput(result.text));
        });
    const save = () => {
        const savedFormat = outputFormat ?? format;
        return execute("saveTextFile", {
            text: output,
            suggestedName: "converted." + (savedFormat.startsWith("yaml") ? "yaml" : savedFormat),
            fileType: "data",
        }).pipe(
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
    const clear = () => {
        setInput("");
        setOutput("");
        setOutputFormat(null);
    };
    return (
        <div className={toolPage}>
            <Heading title={text(locale, "Data Conversion", "データ変換")} />
            <div className={[twoColumn, "items-start"].join(" ")}>
                <Card
                    className={[
                        toolCard,
                        "flex min-w-0 flex-col gap-(--space-12) [&_.code-area]:h-[min(54vh,_530px)]",
                    ].join(" ")}
                >
                    <CardHeader className={[toolbarRow, "items-end min-h-[56px] mb-0"].join(" ")}>
                        <FormField
                            className="flex-auto"
                            label={text(locale, "Input file", "入力ファイル")}
                            nativeLabel={false}
                        >
                            <ButtonGroup
                                className="data-file-action-buttons"
                                aria-label={text(locale, "Input file actions", "入力ファイル操作")}
                            >
                                <Button
                                    variant="outline"
                                    onClick={() => runUiEffect(open())}
                                    disabled={busy}
                                >
                                    {text(locale, "Open file", "ファイルを開く")}
                                </Button>
                                <Button
                                    variant="outline"
                                    onClick={clear}
                                    disabled={!input && !output}
                                >
                                    {text(locale, "Clear", "クリア")}
                                </Button>
                            </ButtonGroup>
                        </FormField>
                    </CardHeader>
                    <CardContent>
                        <Area
                            label={text(locale, "Input data", "入力データ")}
                            value={input}
                            onChange={setInput}
                            placeholder={'{"name":"Petal"}'}
                        />
                    </CardContent>
                </Card>
                <Card
                    className={[
                        toolCard,
                        "flex min-w-0 flex-col gap-(--space-12) [&_.code-area]:h-[min(54vh,_530px)]",
                    ].join(" ")}
                >
                    <CardHeader
                        className={[
                            toolbarRow,
                            "items-end min-h-[56px] mb-0 [&_[data-slot=field]]:flex-[1_1_120px]",
                        ].join(" ")}
                    >
                        <FormField
                            label={text(locale, "Output format", "出力形式")}
                            nativeLabel={false}
                        >
                            <SelectControl
                                className="w-auto min-w-[120px]"
                                value={format}
                                onValueChange={setFormat}
                                options={[
                                    { value: "json", label: "JSON" },
                                    { value: "yaml-block", label: "YAML (block)" },
                                    { value: "yaml-flow", label: "YAML (flow)" },
                                    { value: "toml", label: "TOML" },
                                ]}
                            />
                        </FormField>
                        <FormField
                            label={text(locale, "Indentation", "インデント")}
                            nativeLabel={false}
                        >
                            <SelectControl
                                className="w-auto min-w-[120px]"
                                value={indentation}
                                onValueChange={setIndentation}
                                options={[
                                    { value: "2", label: "2" },
                                    { value: "4", label: "4" },
                                    { value: "tab", label: "Tab" },
                                    { value: "minified", label: "Minified" },
                                ]}
                            />
                        </FormField>
                        <Button onClick={() => runUiEffect(convert())} disabled={busy}>
                            {text(locale, "Convert", "変換")}
                        </Button>
                        <Button
                            variant="outline"
                            onClick={() => runUiEffect(save())}
                            disabled={!output || busy}
                        >
                            {text(locale, "Save output", "出力を保存")}
                        </Button>
                    </CardHeader>
                    <CardContent>
                        <Area
                            label={text(locale, "Output", "出力")}
                            value={output}
                            onChange={setOutput}
                            readOnly={false}
                        />
                    </CardContent>
                </Card>
            </div>
            <OutputMessage locale={locale} error={error} onDismiss={() => setError("")} />
        </div>
    );
}
