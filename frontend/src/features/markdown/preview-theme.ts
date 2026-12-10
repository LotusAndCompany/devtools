import { markdownPreviewClasses } from "@/shared/markdown-preview";

const previewSelectors = markdownPreviewClasses.map((name) => `.${CSS.escape(name)}`);

function collectPreviewRules(rules: CSSRuleList) {
    const previewRules: string[] = [];

    for (const rule of rules) {
        if (rule instanceof CSSLayerBlockRule && rule.name === "base") {
            previewRules.push(...Array.from(rule.cssRules, (baseRule) => baseRule.cssText));
        } else if (
            rule instanceof CSSStyleRule &&
            previewSelectors.some((selector) => rule.selectorText.includes(selector))
        ) {
            previewRules.push(rule.cssText);
        } else if (rule instanceof CSSGroupingRule) {
            previewRules.push(...collectPreviewRules(rule.cssRules));
        }
    }

    return previewRules;
}

function getPreviewStyles() {
    const previewRules = new Set<string>();

    for (const sheet of document.styleSheets) {
        let rules: CSSRuleList;
        try {
            rules = sheet.cssRules;
        } catch {
            continue;
        }
        collectPreviewRules(rules).forEach((rule) => previewRules.add(rule));
    }

    return Array.from(previewRules).join("\n");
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
        const value = appTheme.getPropertyValue(token).trim();
        if (value) previewTheme.setProperty(token, value);
    }
    preview.body.classList.add(...markdownPreviewClasses);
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
