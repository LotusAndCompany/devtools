import { mutedText } from "@/shared/layout-classes";
import { text } from "@/shared/tool-page";
import {
    Table,
    TableBody,
    TableCaption,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "@/shared/components/ui/table";
import type { Locale } from "@/shared/types";
import type { DatabaseQueryTab } from "./types";

interface QueryResultsProps {
    locale: Locale;
    query: DatabaseQueryTab;
}

export function QueryResults({ locale, query }: QueryResultsProps) {
    if (query.columns.length === 0) return null;

    return (
        <div className="max-w-full overflow-hidden border border-border rounded-(--radius-surface) bg-card [&_[data-slot=table-container]]:max-h-[min(50vh,_480px)] [&_[data-slot=table-container]]:overflow-auto [&_table]:w-full [&_table]:border-collapse [&_table]:text-(length:--font-size-caption) [&_th]:max-w-[320px] [&_th]:p-(--space-8) [&_th]:wrap-anywhere [&_th]:border-b [&_th]:border-border [&_th]:text-left [&_th]:align-top [&_th]:sticky [&_th]:top-0 [&_th]:bg-muted [&_td]:max-w-[320px] [&_td]:p-(--space-8) [&_td]:wrap-anywhere [&_td]:border-b [&_td]:border-border [&_td]:text-left [&_td]:align-top [&_em]:text-muted-foreground">
            <Table>
                <TableCaption className="sr-only">
                    {text(locale, "Query results", "クエリ結果")}
                </TableCaption>
                <TableHeader>
                    <TableRow>
                        {query.columns.map((column) => (
                            <TableHead key={column} scope="col">
                                {column}
                            </TableHead>
                        ))}
                    </TableRow>
                </TableHeader>
                <TableBody>
                    {query.rows.map((row, rowIndex) => (
                        <TableRow key={rowIndex}>
                            {row.map((value, columnIndex) => (
                                <TableCell key={columnIndex}>
                                    {value === null ? <em>NULL</em> : String(value)}
                                </TableCell>
                            ))}
                        </TableRow>
                    ))}
                </TableBody>
            </Table>
            {query.truncated && (
                <p className={mutedText}>
                    {text(
                        locale,
                        "Showing the first 1,000 rows.",
                        "先頭の1,000行を表示しています。",
                    )}
                </p>
            )}
        </div>
    );
}
