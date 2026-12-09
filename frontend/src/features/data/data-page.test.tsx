import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import { createOperationRunner } from "@/test/operation-runner";
import type { OperationInput, OperationOutput } from "@/shared/bridge/types";
import { DataPage } from "./data-page";

it("keeps the file extension tied to the converted output", async () => {
    const saveTextFile = vi.fn<
        (input: OperationInput<"saveTextFile">) => OperationOutput<"saveTextFile">
    >((input) => ({
        fileName: input.suggestedName ?? "",
        bytesWritten: input.text.length,
    }));
    const run = createOperationRunner({
        convertData: () => ({ output: '{ "test": true }', message: "" }),
        saveTextFile,
    });
    render(<DataPage locale="en" run={run} active />);
    fireEvent.change(screen.getByRole("textbox", { name: "Input data" }), {
        target: { value: '{"test": true}' },
    });
    fireEvent.click(screen.getByRole("button", { name: "Convert" }));
    const save = screen.getByRole("button", { name: "Save output" });
    await waitFor(() => expect(save.hasAttribute("disabled")).toBe(false));

    const format = screen.getByRole("combobox", { name: "Output format" });
    fireEvent.click(format);
    const toml = await screen.findByRole("option", { name: "TOML" });
    fireEvent.pointerDown(toml, { pointerType: "mouse" });
    fireEvent.click(toml, { detail: 1 });
    await waitFor(() => expect(format.textContent).toContain("TOML"));
    fireEvent.click(save);

    await waitFor(() =>
        expect(saveTextFile).toHaveBeenCalledWith({
            suggestedName: "converted.json",
            text: '{ "test": true }',
            fileType: "data",
        }),
    );
});
