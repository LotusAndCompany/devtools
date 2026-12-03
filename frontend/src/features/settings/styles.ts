export default `
.settings-page {
    max-width: var(--content-max-width);
    margin: 0 auto;
    padding: var(--space-24) var(--space-28) var(--space-40);
}

.settings-actions {
    display: flex;
    align-items: center;
    justify-content: flex-end;
    gap: var(--space-8);
    margin-top: 0;
}
.settings-toggle {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: var(--space-16);
    min-height: 42px;
    padding: var(--space-8) 0;
    border-bottom: var(--border-width) solid var(--border);
    color: var(--foreground);
    font-size: var(--font-size-label);
    cursor: pointer;
}
[data-slot="dialog-content"][data-size="medium"] .settings-page {
    max-width: none;
    margin: 0;
    padding: 0;
}

@media (max-width: 900px) {
    .settings-page {
        padding: var(--space-20) var(--space-16) var(--space-32);
    }
}
`;
