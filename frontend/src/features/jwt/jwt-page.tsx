import { Effect } from "effect";
import { Info } from "lucide-react";
import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { MAX_BRIDGE_VALUE_BYTES } from "@/shared/bridge/contract";
import type { JwtPart, OperationOutput } from "@/shared/bridge/types";
import { Alert, AlertDescription, AlertTitle } from "@/shared/components/ui/alert";
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from "@/shared/components/ui/card";
import { FormField } from "@/shared/components/form-field";
import { Textarea } from "@/shared/components/ui/textarea";
import { forkUiEffect } from "@/shared/effect";
import { codeInput, mutedText, toolCard, toolPage } from "@/shared/layout-classes";
import { cn } from "@/shared/lib/utils";
import { Heading, text } from "@/shared/tool-page";
import type { Locale, ToolPageProps } from "@/shared/types";

type DecodeOutput = OperationOutput<"decodeJwt">;
type Decoded = Extract<DecodeOutput, { status: "decoded" }>;
type DecodeResult = { output: DecodeOutput } | { error: "tooLarge" | "request" };

const headerColor = "text-rose-700 dark:text-rose-400";
const payloadColor = "text-violet-700 dark:text-violet-400";
const signatureColor = "text-sky-700 dark:text-sky-400";
const inputLayout = cn(
    codeInput,
    "m-0 box-border w-full whitespace-pre-wrap [overflow-wrap:anywhere] [tab-size:2] px-2.5 py-2 text-sm leading-6",
);
const jsonLayout =
    "m-0 min-h-24 max-h-120 resize-y overflow-auto whitespace-pre-wrap wrap-anywhere rounded-lg border border-input px-2.5 py-2 text-sm leading-6 focus-visible:outline-ring";
const partErrors = {
    invalidBase64: ["Failed to Base64URL-decode", "Base64URLデコードに失敗しました"],
    invalidJson: ["Invalid JSON", "JSONの形式が不正です"],
    tooLarge: ["Formatted JSON exceeds 1 MiB", "整形後のJSONが1 MiBを超えています"],
} as const;

function TokenInput({
    value,
    decoded,
    onChange,
    placeholder,
    id,
    "aria-describedby": describedBy,
}: {
    value: string;
    decoded?: Decoded;
    onChange: (value: string) => void;
    placeholder: string;
    id?: string;
    "aria-describedby"?: string;
}) {
    const editor = useRef<HTMLTextAreaElement>(null);
    const highlight = useRef<HTMLPreElement>(null);
    const syncScroll = () => {
        if (editor.current && highlight.current) {
            highlight.current.scrollTop = editor.current.scrollTop;
        }
    };
    useLayoutEffect(syncScroll, [decoded]);

    const segments = decoded ? value.split(".") : [];
    const colors = [
        decoded?.header.status === "decoded" ? headerColor : "text-destructive",
        decoded?.payload.status === "decoded" ? payloadColor : "text-destructive",
        signatureColor,
    ];
    return (
        <div className="relative">
            {decoded && (
                <pre
                    ref={highlight}
                    aria-hidden="true"
                    className={cn(
                        inputLayout,
                        "pointer-events-none absolute inset-0 overflow-hidden rounded-lg border border-transparent [scrollbar-gutter:stable]",
                    )}
                >
                    {segments.map((segment, index) => (
                        <span key={index}>
                            {index > 0 && "."}
                            <span className={colors[index]}>{segment}</span>
                        </span>
                    ))}
                    {"\u200b"}
                </pre>
            )}
            <Textarea
                ref={editor}
                id={id}
                aria-describedby={describedBy}
                aria-invalid={
                    decoded &&
                    (decoded.header.status !== "decoded" || decoded.payload.status !== "decoded")
                }
                className={cn(
                    inputLayout,
                    "relative field-sizing-fixed resize-y overflow-auto [scrollbar-gutter:stable]",
                    decoded && "bg-transparent! text-transparent! caret-foreground",
                )}
                rows={5}
                spellCheck={false}
                autoCapitalize="off"
                autoComplete="off"
                placeholder={placeholder}
                value={value}
                onChange={(event) => onChange(event.target.value)}
                onScroll={syncScroll}
            />
        </div>
    );
}

function highlightJson(json: string): ReactNode {
    if (json.length > 32 * 1024) return json;
    const tokens =
        /(?<key>"(?:[^"\\]|\\.)*"(?=\s*:))|(?<string>"(?:[^"\\]|\\.)*")|-?\d+(?:\.\d+)?(?:[eE][+-]?\d+)?|true|false|null/g;
    const contents: ReactNode[] = [];
    let end = 0;
    for (const match of json.matchAll(tokens)) {
        const start = match.index;
        contents.push(json.slice(end, start));
        const color = match.groups?.key
            ? "text-sky-700 dark:text-sky-400"
            : match.groups?.string
              ? "text-emerald-700 dark:text-emerald-400"
              : "text-amber-800 dark:text-amber-400";
        contents.push(
            <span key={start} className={color}>
                {match[0]}
            </span>,
        );
        end = start + match[0].length;
    }
    return [...contents, json.slice(end)];
}

function PartCard({
    label,
    color,
    part,
    locale,
}: {
    label: string;
    color: string;
    part?: JwtPart;
    locale: Locale;
}) {
    return (
        <Card role="region" aria-label={label} className={toolCard}>
            <CardHeader>
                <CardTitle className={color}>{label}</CardTitle>
                {part?.status === "decoded" && (
                    <CardDescription>
                        {text(locale, "Base64URL decoded · JSON", "Base64URLデコード済み · JSON")}
                    </CardDescription>
                )}
            </CardHeader>
            <CardContent>
                {part?.status === "decoded" ? (
                    <pre className={cn(codeInput, jsonLayout)} tabIndex={0}>
                        {highlightJson(part.json)}
                    </pre>
                ) : part ? (
                    <p role="status" className="text-sm text-destructive">
                        {text(locale, partErrors[part.status][0], partErrors[part.status][1])}
                    </p>
                ) : (
                    <p className={mutedText}>{text(locale, "No data", "データなし")}</p>
                )}
            </CardContent>
        </Card>
    );
}

export function JwtPage({ locale, run }: ToolPageProps) {
    const [token, setToken] = useState("");
    const [settled, setSettled] = useState<(DecodeResult & { token: string }) | null>(null);

    useEffect(() => {
        if (!token.trim()) return;
        const setResult = (result: DecodeResult) => setSettled({ ...result, token });
        let cancel: (() => void) | undefined;
        const timer = window.setTimeout(() => {
            if (new TextEncoder().encode(token).length > MAX_BRIDGE_VALUE_BYTES) {
                setResult({ error: "tooLarge" });
                return;
            }
            cancel = forkUiEffect(
                run("decodeJwt", { token }).pipe(
                    Effect.match({
                        onSuccess: (output) => setResult({ output }),
                        onFailure: (error) => {
                            if (error._tag !== "OperationCancelledError") {
                                setResult({
                                    error:
                                        error.code === "SIZE_LIMIT_EXCEEDED"
                                            ? "tooLarge"
                                            : "request",
                                });
                            }
                        },
                    }),
                ),
            );
        }, 180);
        return () => {
            window.clearTimeout(timer);
            cancel?.();
        };
    }, [run, token]);

    const result = settled?.token === token ? settled : null;
    const output = result && "output" in result ? result.output : undefined;
    const decoded = output?.status === "decoded" ? output : undefined;
    const signatureLabel = text(locale, "Signature", "署名");
    return (
        <div className={toolPage}>
            <Heading title={text(locale, "JWT Decoder", "JWTデコーダー")} />
            <div className="flex flex-col gap-(--space-12)">
                <Alert role="note">
                    <Info aria-hidden="true" />
                    <AlertTitle>
                        {text(locale, "Signatures are not verified", "署名は検証されません")}
                    </AlertTitle>
                    <AlertDescription>
                        {text(
                            locale,
                            "Decoding runs locally. No token data is sent over the network.",
                            "デコードはローカルで実行され、トークンはネットワークに送信されません。",
                        )}
                    </AlertDescription>
                </Alert>
                <Card className={toolCard}>
                    <CardContent>
                        <FormField label={text(locale, "Encoded JWT", "エンコード済みJWT")}>
                            <TokenInput
                                value={token}
                                decoded={decoded}
                                placeholder={text(locale, "Paste a JWT here…", "JWTを貼り付け…")}
                                onChange={(value) => {
                                    setToken(value);
                                    setSettled(null);
                                }}
                            />
                        </FormField>
                    </CardContent>
                </Card>
                {output?.status === "invalidStructure" && (
                    <Alert variant="destructive">
                        <AlertDescription>
                            {text(
                                locale,
                                "Invalid JWT structure. Expected header.payload or header.payload.signature.",
                                "JWTの形式が不正です。header.payload または header.payload.signature の形式で入力してください。",
                            )}
                        </AlertDescription>
                    </Alert>
                )}
                {result && "error" in result && (
                    <Alert variant="destructive">
                        <AlertDescription>
                            {result.error === "tooLarge"
                                ? text(
                                      locale,
                                      "JWT input exceeds the size limit.",
                                      "JWTの入力サイズが上限を超えています。",
                                  )
                                : text(
                                      locale,
                                      "Could not decode the JWT.",
                                      "JWTをデコードできませんでした。",
                                  )}
                        </AlertDescription>
                    </Alert>
                )}
                <PartCard
                    label={text(locale, "Header", "ヘッダー")}
                    color={headerColor}
                    part={decoded?.header}
                    locale={locale}
                />
                <PartCard
                    label={text(locale, "Payload", "ペイロード")}
                    color={payloadColor}
                    part={decoded?.payload}
                    locale={locale}
                />
                <Card role="region" aria-label={signatureLabel} className={toolCard}>
                    <CardHeader>
                        <CardTitle className={signatureColor}>{signatureLabel}</CardTitle>
                        {decoded?.signature && (
                            <CardDescription>
                                {text(
                                    locale,
                                    "Raw signature · not decoded or verified",
                                    "署名の原文 · デコード・検証なし",
                                )}
                            </CardDescription>
                        )}
                    </CardHeader>
                    <CardContent>
                        {decoded?.signature ? (
                            <Textarea
                                aria-label={signatureLabel}
                                className={cn(
                                    codeInput,
                                    signatureColor,
                                    "field-sizing-fixed resize-y wrap-anywhere",
                                )}
                                rows={2}
                                readOnly
                                spellCheck={false}
                                value={decoded.signature}
                            />
                        ) : (
                            <p className={mutedText}>{text(locale, "No data", "データなし")}</p>
                        )}
                    </CardContent>
                </Card>
            </div>
        </div>
    );
}
