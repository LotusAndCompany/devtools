import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import { createOperationRunner } from "@/test/operation-runner";
import type { OperationInput, OperationOutput } from "@/shared/bridge/types";
import { MarkdownPage } from "./markdown-page";

it("exports the current source immediately after an edit", async () => {
    const exportMarkdownHtml = vi.fn<
        (input: OperationInput<"exportMarkdownHtml">) => OperationOutput<"exportMarkdownHtml">
    >(() => ({ fileName: "preview.html", bytesWritten: 32 }));
    const run = createOperationRunner({
        renderMarkdown: () => ({ html: "<html><head></head><body>Older preview</body></html>" }),
        exportMarkdownHtml,
    });
    render(<MarkdownPage locale="en" run={run} active />);
    fireEvent.change(screen.getByRole("textbox", { name: "Editor" }), {
        target: { value: "# Revised document" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Export HTML" }));

    await waitFor(() =>
        expect(exportMarkdownHtml).toHaveBeenCalledWith({ markdown: "# Revised document" }),
    );
});
