import type { OperationRunner } from "@/shared/bridge/types";

export type Locale = "en" | "ja";

export type ToolId =
    | "image"
    | "phrase"
    | "command"
    | "http"
    | "data"
    | "db"
    | "qr"
    | "markdown"
    | "timestamp"
    | "regex"
    | "diff";

export type ToolPageProps = {
    locale: Locale;
    run: OperationRunner;
    active?: boolean;
};
