export default `
@layer base {
    html,
    body,
    #root {
        width: 100%;
        min-width: var(--app-min-width);
        min-height: 100%;
        height: 100%;
        margin: 0;
    }

    :where(*) {
        overscroll-behavior: none;
    }

    body {
        color: var(--foreground);
        background: var(--background);
    }

    :where(button, input, textarea, select) {
        font: inherit;
    }

    :where(button) {
        color: inherit;
    }

    :where(strong, b) {
        font-weight: var(--font-weight-semibold);
    }

    ::selection {
        background: var(--primary);
        color: var(--primary-foreground);
    }
}

.tool-page {
    max-width: var(--content-max-width);
    min-height: 100%;
    box-sizing: border-box;
    margin: 0 auto;
    padding: var(--space-24) var(--space-24) var(--space-28);
}

.page-heading {
    margin: 0 0 var(--space-24);
}

.page-heading h1 {
    margin: 0;
    font-size: var(--font-size-title);
    line-height: var(--line-height-title);
    letter-spacing: var(--letter-spacing-title);
}

.input-card,
.result-card {
    --card-spacing: var(--card-padding);
    display: flex;
    min-width: 0;
    flex-direction: column;
    gap: var(--component-gap);
    border: var(--border-width) solid var(--border);
    border-radius: var(--radius-card);
    background: var(--card);
    box-shadow: var(--shadow-card);
}

.tool-page > :is(.input-card, .result-card) + :is(.input-card, .result-card) {
    margin-top: var(--space-12);
}

.toolbar-row,
.button-row,
.action-row,
.result-heading {
    display: flex;
    align-items: center;
    gap: var(--control-gap);
}

.toolbar-row {
    flex-wrap: wrap;
    overflow: visible;
    margin-bottom: var(--space-12);
}

[data-slot="card-header"].toolbar-row {
    margin-bottom: 0;
}

.toolbar-row > [data-slot="field"] ~ [data-slot="button"] {
    align-self: flex-end;
}

[data-slot="card"] > :is(.toolbar-row, .button-row, .action-row) {
    margin-top: 0;
    margin-bottom: 0;
}

.toolbar-row h2 {
    flex: 1 1 auto;
}

.toolbar-row [data-slot="card-title"] {
    flex: 1 1 auto;
}

.button-row {
    flex-wrap: wrap;
    overflow: visible;
    margin-top: var(--space-12);
}

.action-row {
    flex-wrap: wrap;
    justify-content: flex-end;
    margin: var(--space-12) 0;
}

.code-area,
.code-input {
    font-family: var(--font-family-mono) !important;
}

.code-area {
    min-height: var(--code-area-min-height);
    tab-size: 2;
}

.form-grid {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(min(100%, var(--form-grid-min-width)), 1fr));
    gap: var(--layout-gap);
}

.form-grid.two {
    grid-template-columns: repeat(2, minmax(0, 1fr));
}

.two-column {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: var(--layout-gap);
}

.two-column > [data-slot="field"] {
    min-width: 0;
}

.two-column .code-area {
    height: min(54vh, var(--code-area-responsive-max-height));
}

.muted-text {
    color: var(--muted-foreground);
    font-size: var(--font-size-caption);
}

.feedback-message {
    margin: var(--space-12) 0;
}

.feedback-message [data-slot="alert-description"] {
    font-size: var(--font-size-caption);
}

.result-grid {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(var(--result-grid-min-width), 1fr));
    gap: var(--component-gap);
    margin-top: var(--space-16);
}

.result-card {
    min-width: 0;
}

.result-heading {
    justify-content: space-between;
    margin-bottom: var(--space-12);
    color: var(--muted-foreground);
    font-size: var(--font-size-caption);
}

.result-card code {
    display: block;
    overflow-wrap: anywhere;
    font: var(--font-size-button) var(--font-family-mono);
}

.empty-state {
    min-height: var(--empty-state-min-height);
}

.date-time-input {
    display: grid;
    grid-template-columns: minmax(0, 1fr) auto;
    align-items: center;
    gap: var(--space-8);
}

.date-time-input [data-slot="input"] {
    min-width: 0;
}

@media (max-width: 900px) {
    .tool-page {
        padding: var(--space-20) var(--space-16) var(--space-24);
    }
}

@media (max-width: 650px) {
    .two-column,
    .form-grid.two {
        grid-template-columns: 1fr;
    }
}

@media (max-width: 520px) {
    .tool-page {
        padding: var(--space-16) var(--space-12) var(--space-20);
    }

    .toolbar-row > [data-slot="field"] {
        flex: 1 1 140px;
    }
}

.app-shell {
    display: flex;
    width: 100%;
    height: 100vh;
    height: 100dvh;
    min-height: var(--app-min-height);
    box-sizing: border-box;
    overflow: hidden;
    background: var(--background);
    color: var(--foreground);
}

.app-sidebar-header {
    padding: var(--space-20) var(--space-12) var(--space-12);
    gap: var(--space-12);
}

.app-sidebar-search-menu {
    display: none;
}

[data-slot="brand-row"] {
    display: flex;
    align-items: center;
    gap: var(--space-12);
    padding: var(--space-2) var(--space-8) var(--space-12);
}

[data-slot="brand-row"] strong {
    display: block;
    font-size: var(--font-size-section-title);
    font-weight: var(--font-weight-semibold);
}

[data-slot="brand-logo"] {
    width: var(--brand-logo-size);
    height: var(--brand-logo-size);
    flex: 0 0 auto;
    object-fit: contain;
}

.app-sidebar-search {
    height: var(--control-height);
    border-radius: var(--radius-popup);
    background: var(--card);
    color: var(--muted-foreground);
}

.app-sidebar-search [data-slot="input-group-control"] {
    font-size: var(--font-size-label);
}

.app-sidebar-nav {
    min-height: 0;
}

.app-sidebar-menu [data-slot="sidebar-menu-button"] {
    min-height: var(--sidebar-nav-item-height);
    font-size: var(--font-size-label);
}

.group[data-collapsible="icon"] .app-sidebar-header {
    align-items: center;
    padding: var(--space-8);
}

.group[data-collapsible="icon"] [data-slot="brand-row"] {
    justify-content: center;
    padding: 0;
}

.group[data-collapsible="icon"] [data-slot="brand-row"] strong,
.group[data-collapsible="icon"] .app-sidebar-search {
    display: none;
}

.group[data-collapsible="icon"] .app-sidebar-search-menu {
    display: flex;
}

.group[data-collapsible="icon"] .app-sidebar-menu [data-slot="sidebar-menu-button"] {
    min-height: 32px;
}

.app-sidebar-footer {
    gap: var(--space-4);
    padding: var(--space-8) var(--space-12) var(--space-12);
}

.group[data-collapsible="icon"] .app-sidebar-footer {
    padding-right: 0;
    padding-left: 0;
}

.app-main {
    display: flex;
    flex: 1;
    flex-direction: column;
    min-width: 0;
    min-height: 0;
}

[data-slot="app-topbar"] {
    display: flex;
    align-items: center;
    gap: var(--space-12);
    min-height: var(--app-topbar-height);
    padding: var(--space-8) var(--space-16);
    border-bottom: var(--border-width) solid var(--border);
    background: var(--tab-bar);
}

[data-slot="app-topbar-title"] {
    flex: 1;
    font-size: var(--font-size-control);
    font-weight: var(--font-weight-emphasis);
}

[data-slot="page-stack"] {
    flex: 1;
    min-height: 0;
    overflow: auto;
    background: var(--background);
}

[data-slot="page-host"] {
    min-height: 100%;
}

[data-slot="page-host"][hidden] {
    display: none !important;
}
`;
