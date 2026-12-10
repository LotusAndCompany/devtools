import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import type { HttpResponse, OperationInput } from "@/shared/bridge/types";
import { createOperationRunner } from "@/test/operation-runner";
import { HttpPage } from "./http-page";

describe("HttpPage", () => {
    it("sends the entered URL and shows the native response", async () => {
        const requests: OperationInput<"sendHttpRequest">[] = [];
        const response: HttpResponse = {
            status: 201,
            reason: "Created",
            elapsedMs: 8,
            errorCode: 0,
            error: "",
            body: "created item",
            bytes: 12,
        };
        const run = createOperationRunner({
            sendHttpRequest: (input) => {
                requests.push(input);
                return response;
            },
        });

        render(<HttpPage locale="en" run={run} />);
        fireEvent.change(screen.getByLabelText("URL"), {
            target: { value: "https://example.test/items" },
        });
        fireEvent.click(screen.getByRole("button", { name: "Send" }));

        await waitFor(() =>
            expect((screen.getByLabelText("Response body") as HTMLTextAreaElement).value).toBe(
                "created item",
            ),
        );
        expect(requests).toHaveLength(1);
        expect(requests[0]).toMatchObject({
            method: "GET",
            url: "https://example.test/items",
            parameters: [],
        });
    });

    it.each([
        [
            "en",
            "Send",
            "Redirect blocked",
            "This redirect changes the URL scheme, host, or port.",
            "Redirect destination",
            "Response body",
        ],
        [
            "ja",
            "送信",
            "リダイレクトを停止しました",
            "URL のスキーム、ホスト、ポートのいずれかが異なるため",
            "リダイレクト先",
            "レスポンス本文",
        ],
    ] as const)(
        "shows the blocked redirect in %s",
        async (locale, sendLabel, title, explanation, destination, bodyLabel) => {
            const redirectUrl = "https://example.invalid/next";
            const run = createOperationRunner({
                sendHttpRequest: () => ({
                    status: 307,
                    reason: "Temporary Redirect",
                    elapsedMs: 8,
                    errorCode: 0,
                    error: "",
                    body: "redirect response",
                    bytes: 17,
                    blockedRedirectUrl: redirectUrl,
                }),
            });

            render(<HttpPage locale={locale} run={run} />);
            fireEvent.change(screen.getByLabelText("URL"), {
                target: { value: "https://example.test/items" },
            });
            fireEvent.click(screen.getByRole("button", { name: sendLabel }));

            const notice = await screen.findByRole("alert");
            expect(notice.textContent).toContain(title);
            expect(notice.textContent).toContain(explanation);
            expect(notice.textContent).toContain(`${destination}: ${redirectUrl}`);
            expect(screen.queryByRole("link", { name: redirectUrl })).toBeNull();
            expect(screen.getByText(/307 Temporary Redirect/)).toBeTruthy();
            expect((screen.getByLabelText(bodyLabel) as HTMLTextAreaElement).value).toBe(
                "redirect response",
            );
        },
    );

    it("displays network error details while keeping the response body visible", async () => {
        const run = createOperationRunner({
            sendHttpRequest: () => ({
                status: 503,
                reason: "Service Unavailable",
                elapsedMs: 9,
                errorCode: 7,
                error: "Connection refused",
                body: "service diagnostic",
                bytes: 19,
            }),
        });

        render(<HttpPage locale="en" run={run} />);
        fireEvent.change(screen.getByLabelText("URL"), {
            target: { value: "https://example.test/items" },
        });
        fireEvent.click(screen.getByRole("button", { name: "Send" }));

        expect((await screen.findByRole("alert")).textContent).toContain("Connection refused");
        expect((screen.getByLabelText("Response body") as HTMLTextAreaElement).value).toBe(
            "service diagnostic",
        );
    });
});
