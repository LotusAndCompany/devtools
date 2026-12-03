export default `
.markdown-preview-content {
    margin: 0;
    padding: var(--space-12);
    background: var(--card);
    color: var(--foreground);
    font-family: var(--font-family-sans) !important;
    font-size: var(--font-size-control) !important;
    line-height: var(--line-height-preview-body) !important;
}

.markdown-preview-content * {
    font-family: inherit !important;
}

.markdown-preview-content h1,
.markdown-preview-content h2,
.markdown-preview-content h3,
.markdown-preview-content h4,
.markdown-preview-content h5,
.markdown-preview-content h6 {
    margin: 1.15em 0 0.55em;
    font-weight: var(--font-weight-emphasis) !important;
    line-height: var(--line-height-heading) !important;
}

.markdown-preview-content h1 {
    font-size: var(--font-size-title) !important;
}

.markdown-preview-content h2 {
    font-size: var(--font-size-preview-h2) !important;
}

.markdown-preview-content h3 {
    font-size: var(--font-size-emphasis) !important;
}

.markdown-preview-content h4,
.markdown-preview-content h5,
.markdown-preview-content h6 {
    font-size: var(--font-size-preview-h4) !important;
}

.markdown-preview-content h1:first-child,
.markdown-preview-content h2:first-child,
.markdown-preview-content h3:first-child,
.markdown-preview-content h4:first-child,
.markdown-preview-content h5:first-child,
.markdown-preview-content h6:first-child {
    margin-top: 0;
}

.markdown-preview-content p,
.markdown-preview-content ul,
.markdown-preview-content ol,
.markdown-preview-content blockquote,
.markdown-preview-content pre,
.markdown-preview-content table {
    margin: 0 0 0.9em;
}

.markdown-preview-content p,
.markdown-preview-content li,
.markdown-preview-content th,
.markdown-preview-content td,
.markdown-preview-content blockquote {
    font-size: var(--font-size-control) !important;
}

.markdown-preview-content span {
    font-size: inherit !important;
}

.markdown-preview-content ul,
.markdown-preview-content ol {
    padding-inline-start: 1.5em;
}

.markdown-preview-content li + li {
    margin-top: 0.25em;
}

.markdown-preview-content blockquote {
    padding: 0.15em 0 0.15em var(--space-12);
    border-inline-start: 3px solid var(--border);
    color: var(--muted-foreground);
}

.markdown-preview-content a {
    color: var(--primary-hover);
}

.markdown-preview-content pre {
    overflow: auto;
    padding: var(--space-12);
    border-radius: var(--radius-control);
    background: var(--muted);
}

.markdown-preview-content code {
    padding: 0.1em 0.3em;
    border-radius: var(--radius-xs);
    background: var(--muted);
    font-family: var(--font-family-mono) !important;
    font-size: var(--font-size-label) !important;
}

.markdown-preview-content pre code {
    padding: 0;
    background: transparent;
}

.markdown-preview-content table {
    border-collapse: collapse;
}

.markdown-preview-content th,
.markdown-preview-content td {
    padding: var(--space-8);
    border: var(--border-width) solid var(--border);
    text-align: left;
    vertical-align: top;
}

.markdown-preview-content hr {
    border-color: var(--border);
}

.markdown-preview-content img {
    max-width: 100%;
    height: auto;
}
`;
