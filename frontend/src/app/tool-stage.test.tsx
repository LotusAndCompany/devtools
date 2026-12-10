import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import type { OperationOutput } from "@/shared/bridge/types";
import { createOperationRunner } from "@/test/operation-runner";
import { ToolStage } from "./tool-stage";
import type { PageId } from "./tool-registry";

describe("ToolStage", () => {
    it("keeps registry-marked screens mounted while switching pages", async () => {
        const databaseHistory = vi.fn<() => OperationOutput<"databaseHistory">>(() => ({
            history: [],
            selectedFileName: "",
            connected: true,
            connectedType: "sqlite",
        }));
        const run = createOperationRunner({
            databaseHistory,
        });
        const props = {
            activePage: "db" as const,
            locale: "en" as const,
            run,
            databaseNavigationVersion: 0,
            droppedImage: null,
            onDroppedImageConsumed: vi.fn<(id: string) => void>(),
            onNavigate: vi.fn<(page: PageId) => void>(),
        };
        const view = render(<ToolStage {...props} />);
        await screen.findByRole("tabpanel");
        const sql = screen.getByRole("tabpanel").querySelector("textarea")!;
        fireEvent.change(sql, { target: { value: "SELECT 1" } });

        view.rerender(<ToolStage {...props} activePage="welcome" />);
        expect(view.container.querySelector('[data-page="db"]')?.hasAttribute("hidden")).toBe(true);
        view.rerender(<ToolStage {...props} />);

        await waitFor(() =>
            expect(screen.getByRole("tabpanel").querySelector("textarea")?.value).toBe("SELECT 1"),
        );

        databaseHistory.mockClear();
        view.rerender(<ToolStage {...props} databaseNavigationVersion={1} />);
        await waitFor(() => expect(databaseHistory).toHaveBeenCalled());
    });

    it("delivers a dropped image to the image screen", async () => {
        const onDroppedImageConsumed = vi.fn<(id: string) => void>();

        render(
            <ToolStage
                activePage="image"
                locale="en"
                run={createOperationRunner({})}
                databaseNavigationVersion={0}
                droppedImage={{
                    id: "drop-1",
                    imageDataUrl: "data:image/png;base64,original",
                    fileName: "sample.png",
                    width: 32,
                    height: 24,
                }}
                onDroppedImageConsumed={onDroppedImageConsumed}
                onNavigate={() => {}}
            />,
        );

        expect(await screen.findByText(/sample\.png · 32 × 24/)).toBeTruthy();
        expect(onDroppedImageConsumed).toHaveBeenCalledWith("drop-1");
    });
});
