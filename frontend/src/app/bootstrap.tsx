import { createRoot } from "react-dom/client";
import App from "./App";
import { TooltipProvider } from "@/shared/components/ui/tooltip";

export function mountApp() {
    document.addEventListener(
        "wheel",
        (event) => {
            if (event.ctrlKey) event.preventDefault();
        },
        { passive: false },
    );

    const rootElement = document.getElementById("root");
    if (!rootElement) {
        throw new Error("Missing app root element.");
    }

    createRoot(rootElement).render(
        <TooltipProvider>
            <App />
        </TooltipProvider>,
    );
}
