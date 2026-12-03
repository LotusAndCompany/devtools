export default `
.about-page {
    max-width: var(--content-max-width);
    margin: 0 auto;
    padding: var(--space-24) var(--space-28) var(--space-40);
}

.about-card {
    display: flex;
    max-width: var(--dialog-width-wide);
    align-items: center;
    gap: var(--space-20);
}
.about-card strong {
    font-size: var(--font-size-emphasis);
}
.about-card p {
    color: var(--muted-foreground);
    font-size: var(--font-size-label);
}

.about-panel {
    min-height: 250px;
    padding: var(--space-16);
}

.about-brand {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: var(--space-12);
    margin: var(--space-4) 0 var(--space-20);
    font-size: var(--font-size-emphasis);
}

.about-brand img {
    width: 42px;
    height: 42px;
    object-fit: contain;
}

.about-metadata {
    display: grid;
    grid-template-columns: max-content minmax(0, 1fr);
    gap: var(--space-8) var(--space-16);
    margin: 0;
    font-size: var(--font-size-caption);
}

.about-metadata > div {
    display: contents;
}

.about-metadata dt {
    color: var(--muted-foreground);
    text-align: right;
}

.about-metadata dd {
    min-width: 0;
    margin: 0;
    overflow-wrap: anywhere;
}

.about-actions {
    display: flex;
    align-items: center;
    justify-content: flex-end;
    gap: var(--space-12);
    margin-top: var(--space-12);
}

.license-scroll-area {
    width: 100%;
    height: clamp(240px, 55vh, 560px);
    overflow-y: auto;
    overscroll-behavior: contain;
    background: var(--card);
}

.license-scroll-area .markdown-preview-content {
    overflow-wrap: anywhere;
}

.license-scroll-area .markdown-preview-content pre {
    white-space: pre-wrap;
}

.license-scroll-area .markdown-preview-content table {
    width: 100%;
}

.license-status {
    margin: 0;
    padding: var(--space-12);
    color: var(--muted-foreground);
}

@media (max-width: 900px) {
    .about-page {
        padding: var(--space-20) var(--space-16) var(--space-32);
    }
}
`;
