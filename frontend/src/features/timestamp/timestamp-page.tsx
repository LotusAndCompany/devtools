import { toolPage, toolCard } from "@/shared/layout-classes";
import { useState } from "react";
import { Effect } from "effect";
import { Button } from "@/shared/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/shared/components/ui/card";
import { DateTimeInput } from "@/shared/components/date-time-input";
import { FormField } from "@/shared/components/form-field";
import { Input } from "@/shared/components/ui/input";
import { toast } from "@/shared/components/ui/toast";
import { runUiEffect } from "@/shared/effect";
import { Heading, OutputMessage, text, useOperation } from "@/shared/tool-page";
import type { ToolPageProps } from "@/shared/types";

type TimestampValues = {
    seconds: string;
    milliseconds: string;
    local: string;
    utc: string;
    isoUtc: string;
    isoLocal: string;
};

const padDatePart = (value: number) => String(value).padStart(2, "0");

function toLocalInput(date: Date, utc = false) {
    const year = utc ? date.getUTCFullYear() : date.getFullYear();
    const month = padDatePart((utc ? date.getUTCMonth() : date.getMonth()) + 1);
    const day = padDatePart(utc ? date.getUTCDate() : date.getDate());
    const hour = padDatePart(utc ? date.getUTCHours() : date.getHours());
    const minute = padDatePart(utc ? date.getUTCMinutes() : date.getMinutes());
    const seconds = padDatePart(utc ? date.getUTCSeconds() : date.getSeconds());
    const milliseconds = String(utc ? date.getUTCMilliseconds() : date.getMilliseconds()).padStart(
        3,
        "0",
    );
    return `${year}-${month}-${day}T${hour}:${minute}:${seconds}.${milliseconds}`;
}

function toLocalIso(date: Date) {
    const offset = -date.getTimezoneOffset();
    const sign = offset >= 0 ? "+" : "-";
    const absoluteOffset = Math.abs(offset);
    return `${toLocalInput(date)}${sign}${padDatePart(Math.floor(absoluteOffset / 60))}:${padDatePart(absoluteOffset % 60)}`;
}

function toUtcIsoInput(value: string) {
    const match = /^(\d{4}-\d{2}-\d{2}T\d{2}:\d{2})(?::(\d{2})(?:\.(\d{1,3}))?)?$/.exec(value);
    if (!match) return `${value}Z`;
    return `${match[1]}:${match[2] ?? "00"}.${(match[3] ?? "").padEnd(3, "0")}Z`;
}

function timestampValues(date: Date): TimestampValues {
    return {
        seconds: String(Math.floor(date.getTime() / 1000)),
        milliseconds: String(date.getTime()),
        local: toLocalInput(date),
        utc: toLocalInput(date, true),
        isoUtc: date.toISOString(),
        isoLocal: toLocalIso(date),
    };
}

export function TimestampPage({ locale, run }: ToolPageProps) {
    const { busy, error, execute, setError } = useOperation(run);
    const [values, setValues] = useState<TimestampValues>(() => timestampValues(new Date()));
    const convert = (key: keyof TimestampValues) =>
        Effect.gen(function* () {
            const source =
                key === "seconds" ? "seconds" : key === "milliseconds" ? "milliseconds" : "iso";
            const localDate = new Date(values.local);
            const value =
                key === "local"
                    ? Number.isNaN(localDate.getTime())
                        ? values.local
                        : localDate.toISOString()
                    : key === "utc"
                      ? toUtcIsoInput(values.utc)
                      : key === "isoUtc"
                        ? values.isoUtc
                        : key === "isoLocal"
                          ? values.isoLocal
                          : values[key];
            const result = yield* execute("convertTimestamp", { value, source });
            if (!result) return;
            const instant = new Date(result.utc);
            yield* Effect.sync(() =>
                setValues({
                    seconds: result.seconds,
                    milliseconds: result.milliseconds,
                    local: toLocalInput(instant),
                    utc: toLocalInput(instant, true),
                    isoUtc: result.utc,
                    isoLocal: result.local,
                }),
            );
        });
    const copy = (value: string) =>
        execute("copyToClipboard", { text: value }).pipe(
            Effect.tap((result) =>
                Effect.sync(() => {
                    if (result?.copied)
                        toast.add({
                            title: text(
                                locale,
                                "Copied to clipboard.",
                                "クリップボードにコピーしました。",
                            ),
                            type: "success",
                        });
                }),
            ),
        );
    const row = (key: keyof TimestampValues, label: string, dateTime = false) => (
        <div
            className="grid grid-cols-[minmax(0,_1fr)_auto_auto] gap-(--space-4) items-end [&_[data-slot=field]]:min-w-0"
            key={key}
            role="group"
            aria-label={label}
        >
            <FormField label={label}>
                {dateTime ? (
                    <DateTimeInput
                        locale={locale}
                        value={values[key]}
                        placeholder={dateTime ? "YYYY-MM-DDTHH:mm:ss.SSS" : undefined}
                        onValueChange={(value) =>
                            setValues((current) => ({ ...current, [key]: value }))
                        }
                        aria-label={label}
                    />
                ) : (
                    <Input
                        value={values[key]}
                        onChange={(event) =>
                            setValues((current) => ({ ...current, [key]: event.target.value }))
                        }
                    />
                )}
            </FormField>
            <Button
                variant="outline"
                size="sm"
                disabled={busy}
                onClick={() => runUiEffect(convert(key))}
            >
                {text(locale, "Convert", "変換")}
            </Button>
            <Button
                variant="ghost"
                size="sm"
                disabled={busy}
                onClick={() => runUiEffect(copy(values[key]))}
            >
                {text(locale, "Copy", "コピー")}
            </Button>
        </div>
    );
    return (
        <div className={toolPage}>
            <Heading title={text(locale, "Timestamp Conversion", "タイムスタンプ変換")} />
            <div className="flex items-center justify-between gap-(--space-12) mb-(--space-12)">
                <Button variant="outline" onClick={() => setValues(timestampValues(new Date()))}>
                    {text(locale, "Now", "現在時刻")}
                </Button>
            </div>
            <div className="grid grid-cols-[repeat(3,_minmax(0,_1fr))] gap-(--space-12) max-[820px]:grid-cols-[minmax(0,_1fr)]">
                <Card role="region" className={toolCard}>
                    <CardHeader>
                        <CardTitle>
                            {text(locale, "Unix Timestamp", "Unixタイムスタンプ")}
                        </CardTitle>
                    </CardHeader>
                    <CardContent className="flex flex-col gap-(--space-12)">
                        {row("seconds", text(locale, "Seconds", "秒"))}
                        {row("milliseconds", text(locale, "Milliseconds", "ミリ秒"))}
                    </CardContent>
                </Card>
                <Card
                    role="region"
                    aria-label={text(locale, "Date & Time", "日時")}
                    className={toolCard}
                >
                    <CardHeader>
                        <CardTitle>{text(locale, "Date & Time", "日時")}</CardTitle>
                    </CardHeader>
                    <CardContent className="flex flex-col gap-(--space-12)">
                        {row("local", text(locale, "Local", "ローカル"), true)}
                        {row("utc", text(locale, "UTC", "UTC"), true)}
                    </CardContent>
                </Card>
                <Card role="region" className={toolCard}>
                    <CardHeader>
                        <CardTitle>ISO 8601</CardTitle>
                    </CardHeader>
                    <CardContent className="flex flex-col gap-(--space-12)">
                        {row("isoUtc", text(locale, "UTC", "UTC"))}
                        {row("isoLocal", text(locale, "Local", "ローカル"))}
                    </CardContent>
                </Card>
            </div>
            <OutputMessage locale={locale} error={error} onDismiss={() => setError("")} />
        </div>
    );
}
