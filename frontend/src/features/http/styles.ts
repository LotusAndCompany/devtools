export default `
:where([data-page="http"]) .http-request-row {
    display: grid;
    grid-template-columns: 120px minmax(0, 1fr) auto;
    gap: var(--space-12);
    align-items: end;
}
:where([data-page="http"]) .http-options {
    margin: var(--space-16) 0;
}
:where([data-page="http"]) .http-options .code-area {
    min-height: 130px;
}
:where([data-page="http"]) .http-parameter-grid {
    display: grid;
    grid-template-columns: repeat(3, minmax(150px, 1fr));
    gap: var(--space-8);
    overflow-x: auto;
}
:where([data-page="http"]) .http-parameter-row {
    display: grid;
    grid-column: 1 / -1;
    grid-template-columns: repeat(3, minmax(150px, 1fr));
    gap: var(--space-8);
}
:where([data-page="http"]) .auth-card {
    display: flex;
    flex-direction: column;
    gap: var(--space-12);
}
:where([data-page="http"]) .http-workspace {
    display: grid;
    grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
    gap: var(--space-12);
    margin-top: var(--space-12);
}

:where([data-page="http"]) .http-tabs-card {
    min-width: 0;
    min-height: 330px;
    overflow: hidden;
}

:where([data-page="http"]) .http-tabs-content {
    display: flex;
    flex: 1;
    min-height: 0;
    flex-direction: column;
}

:where([data-page="http"]) .http-tabs {
    display: flex;
    flex: 1;
    min-height: 0;
    flex-direction: column;
    gap: 0;
}

:where([data-page="http"]) .http-tabs > [data-slot="tabs-list"] {
    flex: 0 0 auto;
}

:where([data-page="http"]) .http-tab-panel {
    flex: 1;
    min-height: 280px;
    padding: var(--space-12);
}

:where([data-page="http"]) .http-response-panel {
    min-width: 0;
    min-height: 330px;
}

:where([data-page="http"]) .http-response-panel .code-area {
    min-height: 280px;
}

:where([data-page="http"]) .http-response-content {
    display: flex;
    flex: 1;
    min-height: 0;
    flex-direction: column;
}

@media (max-width: 820px) {
    :where([data-page="http"]) .http-workspace {
        grid-template-columns: minmax(0, 1fr);
    }
}
@media (max-width: 650px) {
    :where([data-page="http"]) .http-options {
        grid-template-columns: 1fr;
    }
}
@media (max-width: 650px) {
    :where([data-page="http"]) .http-request-row {
        grid-template-columns: 95px minmax(0, 1fr);
    }
}
@media (max-width: 650px) {
    :where([data-page="http"]) .http-request-row > [data-slot="button"] {
        grid-column: 1 / -1;
        justify-self: end;
    }
}
`;
