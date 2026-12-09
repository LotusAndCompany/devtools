import { codeArea } from "@/shared/layout-classes";
import { useCallback, useState } from "react";
import { Effect } from "effect";
import { FormField } from "@/shared/components/form-field";
import { FeedbackAlert } from "@/shared/components/feedback-alert";
import { Textarea } from "@/shared/components/ui/textarea";
import {
    OperationCancelledError,
    type OperationInput,
    type OperationRunner,
    type OperationName,
} from "@/shared/bridge/types";
import type { Locale } from "@/shared/types";

export const text = (locale: Locale, en: string, ja: string) => (locale === "ja" ? ja : en);

export function useOperation(run: OperationRunner) {
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState("");
    const execute = useCallback(
        <Name extends OperationName>(operation: Name, payload: OperationInput<Name>) =>
            Effect.sync(() => {
                setBusy(true);
                setError("");
            }).pipe(
                Effect.flatMap(() => run(operation, payload)),
                Effect.catch((reason) =>
                    Effect.sync(() => {
                        if (reason instanceof OperationCancelledError) return null;
                        setError(reason instanceof Error ? reason.message : String(reason));
                        return null;
                    }),
                ),
                Effect.ensuring(Effect.sync(() => setBusy(false))),
            ),
        [run],
    );
    return { busy, error, execute, setError };
}

export function Heading({ title }: { title: string }) {
    return (
        <header className="sr-only">
            <h1>{title}</h1>
        </header>
    );
}

export function Area({
    label,
    value,
    onChange,
    placeholder,
    rows = 12,
    readOnly = false,
}: {
    label: string;
    value: string;
    onChange?: (value: string) => void;
    placeholder?: string;
    rows?: number;
    readOnly?: boolean;
}) {
    return (
        <FormField label={label}>
            <Textarea
                className={codeArea}
                rows={rows}
                value={value}
                onChange={(event) => onChange?.(event.target.value)}
                placeholder={placeholder}
                readOnly={readOnly}
                spellCheck={false}
            />
        </FormField>
    );
}

export function OutputMessage({
    locale,
    error,
    onDismiss,
}: {
    locale: Locale;
    error: string;
    onDismiss: () => void;
}) {
    if (!error) return null;

    return (
        <FeedbackAlert
            title={text(locale, "Operation failed", "処理に失敗しました")}
            description={error}
            onDismiss={onDismiss}
            dismissLabel={text(locale, "Dismiss", "閉じる")}
        />
    );
}
