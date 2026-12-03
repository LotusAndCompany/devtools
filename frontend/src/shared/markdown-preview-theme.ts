import previewStyles from "./markdown-preview.css?inline";

export const markdownContent = "markdown-preview-content";

const previewTokens = new Set(
    Array.from(previewStyles.matchAll(/var\((--[\w-]+)/g), ([, token]) => token),
);

export function applyMarkdownPreviewTheme(frame: HTMLIFrameElement | null) {
    const preview = frame?.contentDocument;
    if (!preview?.body) return;

    const appTheme = getComputedStyle(document.documentElement);
    const previewTheme = preview.documentElement.style;
    previewTheme.colorScheme = appTheme.colorScheme;
    for (const token of previewTokens) {
        previewTheme.setProperty(token, appTheme.getPropertyValue(token).trim());
    }
    preview.body.classList.add(markdownContent);

    if (!preview.getElementById("devtools-preview-theme")) {
        const style = preview.createElement("style");
        style.id = "devtools-preview-theme";
        style.textContent = previewStyles;
        preview.head.appendChild(style);
    }
}

export function watchMarkdownPreviewTheme(applyPreviewTheme: () => void) {
    const observer = new MutationObserver(applyPreviewTheme);
    observer.observe(document.documentElement, {
        attributes: true,
        attributeFilter: ["class"],
    });
    applyPreviewTheme();
    return () => observer.disconnect();
}
