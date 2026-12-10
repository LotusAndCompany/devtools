function getPreviewStyles() {
    for (const sheet of document.styleSheets) {
        for (const rule of sheet.cssRules) {
            if (rule instanceof CSSLayerBlockRule && rule.name === "markdown-preview") {
                return Array.from(rule.cssRules, (child) => child.cssText).join("\n");
            }
        }
    }
    return "";
}

export function applyMarkdownPreviewTheme(frame: HTMLIFrameElement | null) {
    const preview = frame?.contentDocument;
    if (!preview?.body) return;

    let style = preview.getElementById("petal-preview-theme");
    if (!style) {
        const previewStyles = getPreviewStyles();
        if (!previewStyles) return;
        style = preview.createElement("style");
        style.id = "petal-preview-theme";
        style.textContent = previewStyles;
        preview.head.appendChild(style);
    }

    const previewTokens = new Set(
        Array.from((style.textContent ?? "").matchAll(/var\((--[\w-]+)/g), ([, token]) => token),
    );
    const appTheme = getComputedStyle(document.documentElement);
    const previewTheme = preview.documentElement.style;
    previewTheme.colorScheme = appTheme.colorScheme;
    for (const token of previewTokens) {
        previewTheme.setProperty(token, appTheme.getPropertyValue(token).trim());
    }
    preview.body.classList.add("markdown-preview-content");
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
