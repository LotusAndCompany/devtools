export default `
:where([data-page="db"]) .database-toolbar {
    display: flex;
    align-items: center;
    gap: var(--space-8);
    min-height: 42px;
    margin-bottom: var(--space-12);
}

:where([data-page="db"]) .database-toolbar .connection-name {
    flex: 1;
    overflow: hidden;
    color: var(--muted-foreground);
    font-size: var(--font-size-caption);
    text-overflow: ellipsis;
    white-space: nowrap;
}

:where([data-page="db"]) .db-layout {
    min-height: 0;
}

:where([data-page="db"]) .db-sidebar {
    max-height: 100%;
    overflow: auto;
}

:where([data-page="db"]) .db-table-item {
    width: 100%;
    justify-content: flex-start;
    font-family: var(--font-family-mono);
}

:where([data-page="db"]) .db-query-tabs {
    display: flex;
    flex-direction: column;
    min-height: 0;
}
:where([data-page="db"]) .db-query-card {
    min-height: 0;
}

:where([data-page="db"]) .db-query-card-content {
    display: flex;
    min-width: 0;
    flex-direction: column;
}

:where([data-page="db"]) .db-query-tabs [data-slot="tabs-list"] {
    overflow-x: auto;
}

:where([data-page="db"]) .db-query-tabs-header {
    display: flex;
    min-width: 0;
    align-items: center;
    gap: var(--space-8);
}

:where([data-page="db"]) .db-query-tabs-header [data-slot="tabs-list"] {
    min-width: 0;
    flex: 1;
}

:where([data-page="db"]) .db-query-tab {
    display: inline-flex;
    align-items: center;
    gap: var(--space-8);
}

:where([data-page="db"]) .db-query-panel {
    display: flex;
    min-height: 0;
    flex-direction: column;
    gap: var(--space-12);
    padding-top: var(--space-12);
}
:where([data-page="db"]) .db-query-panel[hidden] {
    display: none !important;
}

:where([data-page="db"]) .db-query-panel .code-area {
    min-height: 180px;
}

:where([data-page="db"]) .db-layout {
    display: grid;
    grid-template-columns: minmax(260px, 0.65fr) minmax(0, 1.35fr);
    gap: var(--space-16);
    align-items: start;
}
:where([data-page="db"]) .db-sidebar,
:where([data-page="db"]) .db-workspace {
    display: flex;
    flex-direction: column;
    gap: var(--space-12);
}
:where([data-page="db"]) .db-table-list {
    display: flex;
    flex-direction: column;
    gap: var(--space-8);
}
.db-connection-content {
    display: flex;
    flex-direction: column;
    gap: var(--space-16);
}

.db-connection-content .db-history-section {
    display: flex;
    flex-direction: column;
    gap: var(--space-12);
}

.db-connection-content .history-list {
    gap: var(--space-8);
}

.db-connection-content .db-history-section h2,
.db-connection-content .db-connect-form h2 {
    margin: 0;
}

.db-connection-content .db-connect-form {
    display: flex;
    align-items: flex-start;
    flex-direction: column;
    gap: var(--space-16);
}

.db-connection-content .db-connect-form > .selected-file,
.db-connection-content .db-connect-form > .button-row {
    width: 100%;
}

.db-connection-content .db-connect-form.has-history {
    padding-top: var(--space-12);
    border-top: var(--border-width) solid var(--border);
}

.db-connection-content .db-connect-form > .button-row {
    margin-top: 0;
}

.db-connection-content .selected-file {
    padding: var(--space-8);
    overflow-wrap: anywhere;
    border-radius: var(--radius-sm);
    background: var(--muted);
    color: var(--muted-foreground);
    font-size: var(--font-size-caption);
}
.db-connection-content .history-item {
    justify-content: space-between;
    gap: var(--space-8);
    border-radius: var(--radius-control);
}

.db-connection-content .history-item [data-slot="item-content"] {
    min-width: 0;
}

.db-connection-content .history-item [data-slot="item-title"],
.db-connection-content .history-item [data-slot="item-description"] {
    overflow: hidden;
    font-size: var(--font-size-micro);
    text-overflow: ellipsis;
    white-space: nowrap;
}

.db-connection-content .history-item [data-slot="item-description"] {
    color: var(--muted-foreground);
}
:where([data-page="db"]) .table-wrap {
    max-width: 100%;
    overflow: hidden;
    border: var(--border-width) solid var(--border);
    border-radius: var(--radius-surface);
    background: var(--card);
}
:where([data-page="db"]) .table-wrap [data-slot="table-container"] {
    max-height: min(50vh, 480px);
    overflow: auto;
}
:where([data-page="db"]) .table-wrap table {
    width: 100%;
    border-collapse: collapse;
    font-size: var(--font-size-caption);
}
:where([data-page="db"]) .table-wrap th,
:where([data-page="db"]) .table-wrap td {
    max-width: 320px;
    padding: var(--space-8) var(--space-8);
    overflow-wrap: anywhere;
    border-bottom: var(--border-width) solid var(--border);
    text-align: left;
    vertical-align: top;
}
:where([data-page="db"]) .table-wrap th {
    position: sticky;
    top: 0;
    background: var(--muted);
}
:where([data-page="db"]) .table-wrap em {
    color: var(--muted-foreground);
}

@media (max-width: 900px) {
    :where([data-page="db"]) .db-layout {
        grid-template-columns: 1fr;
    }
}
`;
