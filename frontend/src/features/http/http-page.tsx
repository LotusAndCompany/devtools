import { toolPage, toolCard, toolbarRow, mutedText, emptyState } from "@/shared/layout-classes";
import { useState } from "react";
import { Effect } from "effect";
import { Button } from "@/shared/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/shared/components/ui/card";
import { Empty, EmptyDescription, EmptyHeader } from "@/shared/components/ui/empty";
import { FormField } from "@/shared/components/form-field";
import { FeedbackAlert } from "@/shared/components/feedback-alert";
import { Input } from "@/shared/components/ui/input";
import { SelectControl } from "@/shared/components/select-control";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/shared/components/ui/tabs";
import { runUiEffect } from "@/shared/effect";
import type { HttpMethod, HttpResponse } from "@/shared/bridge/types";
import { Area, Heading, OutputMessage, text, useOperation } from "@/shared/tool-page";
import type { ToolPageProps } from "@/shared/types";

export function HttpPage({ locale, run }: ToolPageProps) {
    const { busy, error, execute, setError } = useOperation(run);
    const [method, setMethod] = useState<HttpMethod>("GET");
    const [url, setUrl] = useState("");
    const [headers, setHeaders] = useState("");
    const [username, setUsername] = useState("");
    const [password, setPassword] = useState("");
    const [body, setBody] = useState("");
    const [parameters, setParameters] = useState<
        Array<{ key: string; value: string; description: string }>
    >(Array.from({ length: 10 }, () => ({ key: "", value: "", description: "" })));
    const [response, setResponse] = useState<HttpResponse | null>(null);
    const [httpTab, setHttpTab] = useState("parameters");
    const send = () =>
        Effect.gen(function* () {
            const parsedHeaders: Record<string, string> = {};
            for (const line of headers.split(/\r?\n/)) {
                if (!line.trim()) continue;
                const separator = line.indexOf(":");
                if (separator <= 0) {
                    yield* Effect.sync(() =>
                        setError(
                            text(
                                locale,
                                "Each header must use the name: value format.",
                                "ヘッダーは name: value の形式で入力してください。",
                            ),
                        ),
                    );
                    return;
                }
                parsedHeaders[line.slice(0, separator).trim()] = line.slice(separator + 1).trim();
            }
            const result = yield* execute("sendHttpRequest", {
                method,
                url,
                headers: parsedHeaders,
                username,
                password,
                body,
                parameters: parameters.filter((parameter) => parameter.key.trim()),
            });
            if (result) yield* Effect.sync(() => setResponse(result));
        });
    return (
        <div className={toolPage}>
            <Heading title={text(locale, "HTTP Request", "HTTPリクエスト")} />
            <Card className={toolCard}>
                <CardContent>
                    <div className="grid grid-cols-[120px_minmax(0,_1fr)_auto] gap-(--space-12) items-end max-[650px]:grid-cols-[95px_minmax(0,_1fr)] max-[650px]:[&>[data-slot=button]]:col-span-full max-[650px]:[&>[data-slot=button]]:justify-self-end">
                        <FormField label={text(locale, "Method", "メソッド")} nativeLabel={false}>
                            <SelectControl
                                value={method}
                                onValueChange={setMethod}
                                options={[
                                    { value: "GET", label: "GET" },
                                    { value: "POST", label: "POST" },
                                    { value: "PUT", label: "PUT" },
                                    { value: "DELETE", label: "DELETE" },
                                ]}
                            />
                        </FormField>
                        <FormField label="URL">
                            <Input
                                value={url}
                                onChange={(event) => setUrl(event.target.value)}
                                placeholder="https://api.example.com/v1/items"
                            />
                        </FormField>
                        <Button onClick={() => runUiEffect(send())} disabled={busy}>
                            {busy
                                ? text(locale, "Sending…", "送信中…")
                                : text(locale, "Send", "送信")}
                        </Button>
                    </div>
                </CardContent>
            </Card>
            <div className="grid grid-cols-[minmax(0,_1fr)_minmax(0,_1fr)] gap-(--space-12) mt-(--space-12) max-[820px]:grid-cols-[minmax(0,_1fr)]">
                <Card className="min-w-0 min-h-[330px] overflow-hidden py-0">
                    <CardContent className="flex flex-1 min-h-0 flex-col p-0">
                        <Tabs
                            className="flex flex-1 min-h-0 flex-col gap-0 [&>[data-slot=tabs-list]]:flex-none"
                            value={httpTab}
                            onValueChange={(value) => setHttpTab(String(value))}
                        >
                            <TabsList variant="line">
                                <TabsTrigger value="parameters">
                                    {text(locale, "Parameters", "パラメーター")}
                                </TabsTrigger>
                                <TabsTrigger value="authentication">
                                    {text(locale, "Authentication", "認証")}
                                </TabsTrigger>
                                <TabsTrigger value="headers">
                                    {text(locale, "Headers", "ヘッダー")}
                                </TabsTrigger>
                                <TabsTrigger value="body">
                                    {text(locale, "Body", "本文")}
                                </TabsTrigger>
                            </TabsList>
                            <TabsContent
                                className="flex-1 min-h-[280px] p-(--space-12)"
                                value="parameters"
                            >
                                <div className="grid grid-cols-[repeat(3,_minmax(150px,_1fr))] gap-(--space-8) overflow-x-auto">
                                    <strong>{text(locale, "Key", "キー")}</strong>
                                    <strong>{text(locale, "Value", "値")}</strong>
                                    <strong>{text(locale, "Description", "説明")}</strong>
                                    {parameters.map((parameter, index) => (
                                        <div
                                            className="grid col-span-full grid-cols-[repeat(3,_minmax(150px,_1fr))] gap-(--space-8)"
                                            key={index}
                                        >
                                            <Input
                                                aria-label={`${text(locale, "Parameter key", "パラメーターキー")} ${index + 1}`}
                                                value={parameter.key}
                                                onChange={(event) =>
                                                    setParameters((current) =>
                                                        current.map((item, itemIndex) =>
                                                            itemIndex === index
                                                                ? {
                                                                      ...item,
                                                                      key: event.target.value,
                                                                  }
                                                                : item,
                                                        ),
                                                    )
                                                }
                                            />
                                            <Input
                                                aria-label={`${text(locale, "Parameter value", "パラメーター値")} ${index + 1}`}
                                                value={parameter.value}
                                                onChange={(event) =>
                                                    setParameters((current) =>
                                                        current.map((item, itemIndex) =>
                                                            itemIndex === index
                                                                ? {
                                                                      ...item,
                                                                      value: event.target.value,
                                                                  }
                                                                : item,
                                                        ),
                                                    )
                                                }
                                            />
                                            <Input
                                                aria-label={`${text(locale, "Parameter description", "パラメーター説明")} ${index + 1}`}
                                                value={parameter.description}
                                                onChange={(event) =>
                                                    setParameters((current) =>
                                                        current.map((item, itemIndex) =>
                                                            itemIndex === index
                                                                ? {
                                                                      ...item,
                                                                      description:
                                                                          event.target.value,
                                                                  }
                                                                : item,
                                                        ),
                                                    )
                                                }
                                            />
                                        </div>
                                    ))}
                                </div>
                            </TabsContent>
                            <TabsContent
                                className="flex-1 min-h-[280px] p-(--space-12)"
                                value="authentication"
                            >
                                <div className="flex flex-col gap-(--space-12)">
                                    <FormField label={text(locale, "Username", "ユーザー名")}>
                                        <Input
                                            autoComplete="username"
                                            value={username}
                                            onChange={(event) => setUsername(event.target.value)}
                                        />
                                    </FormField>
                                    <FormField label={text(locale, "Password", "パスワード")}>
                                        <Input
                                            type="password"
                                            autoComplete="current-password"
                                            value={password}
                                            onChange={(event) => setPassword(event.target.value)}
                                        />
                                    </FormField>
                                </div>
                            </TabsContent>
                            <TabsContent
                                className="flex-1 min-h-[280px] p-(--space-12)"
                                value="headers"
                            >
                                <Area
                                    label={text(
                                        locale,
                                        "Headers (one name: value per line)",
                                        "ヘッダー (1行に1つ name: value)",
                                    )}
                                    value={headers}
                                    onChange={setHeaders}
                                    rows={12}
                                    placeholder="Accept: application/json"
                                />
                            </TabsContent>
                            <TabsContent
                                className="flex-1 min-h-[280px] p-(--space-12)"
                                value="body"
                            >
                                <Area
                                    label={text(locale, "Request body", "リクエスト本文")}
                                    value={body}
                                    onChange={setBody}
                                    rows={12}
                                />
                            </TabsContent>
                        </Tabs>
                    </CardContent>
                </Card>
                <Card
                    role="region"
                    className={[
                        toolCard,
                        "min-w-0 min-h-[330px] [&_.code-area]:min-h-[280px]",
                    ].join(" ")}
                >
                    <CardHeader className={toolbarRow}>
                        <CardTitle>{text(locale, "Response", "レスポンス")}</CardTitle>
                        {response && (
                            <span className={mutedText}>
                                {String(response.status ?? "")} {String(response.reason ?? "")} ·{" "}
                                {String(response.elapsedMs ?? "")} ms ·{" "}
                                {String(response.bytes ?? "")} B
                            </span>
                        )}
                    </CardHeader>
                    <CardContent className="flex flex-1 min-h-0 flex-col">
                        {response ? (
                            <>
                                {response.blockedRedirectUrl && (
                                    <FeedbackAlert
                                        title={text(
                                            locale,
                                            "Redirect blocked",
                                            "リダイレクトを停止しました",
                                        )}
                                        description={
                                            <div>
                                                <div>
                                                    {text(
                                                        locale,
                                                        "This redirect changes the URL scheme, host, or port. Petal did not send the request to the destination.",
                                                        "URL のスキーム、ホスト、ポートのいずれかが異なるため、リダイレクト先にはリクエストを送信しませんでした。",
                                                    )}
                                                </div>
                                                <div className="mt-1 wrap-anywhere">
                                                    {text(
                                                        locale,
                                                        "Redirect destination",
                                                        "リダイレクト先",
                                                    )}
                                                    {": "}
                                                    {response.blockedRedirectUrl}
                                                </div>
                                            </div>
                                        }
                                    />
                                )}
                                {response.errorCode !== 0 && response.error && (
                                    <FeedbackAlert
                                        title={
                                            text(locale, "Request error", "リクエストエラー") +
                                            " (" +
                                            String(response.errorCode) +
                                            ")"
                                        }
                                        description={response.error}
                                    />
                                )}
                                <Area
                                    label={text(locale, "Response body", "レスポンス本文")}
                                    value={String(response.body ?? "")}
                                    readOnly
                                    rows={16}
                                />
                            </>
                        ) : (
                            <Empty className={emptyState}>
                                <EmptyHeader>
                                    <EmptyDescription>
                                        {text(
                                            locale,
                                            "No response yet.",
                                            "レスポンスはありません。",
                                        )}
                                    </EmptyDescription>
                                </EmptyHeader>
                            </Empty>
                        )}
                    </CardContent>
                </Card>
            </div>
            <OutputMessage locale={locale} error={error} onDismiss={() => setError("")} />
        </div>
    );
}
