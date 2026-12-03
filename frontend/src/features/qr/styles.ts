export default `
:where([data-page="qr"]) .qr-layout {
    display: grid;
    grid-template-columns: minmax(270px, 1fr) minmax(260px, 0.8fr);
    gap: var(--space-16);
    align-items: start;
}
:where([data-page="qr"]) .qr-layout .input-card {
    display: flex;
    flex-direction: column;
    gap: var(--space-12);
}
:where([data-page="qr"]) .qr-input-content {
    display: flex;
    flex-direction: column;
    gap: var(--space-12);
}
:where([data-page="qr"]) .qr-preview {
    display: flex;
    min-height: 300px;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: var(--space-12);
    color: var(--muted-foreground);
}
:where([data-page="qr"]) .qr-code-frame {
    width: fit-content;
    max-width: 100%;
}
:where([data-page="qr"]) .qr-code-frame img {
    display: block;
    width: min(100%, 280px);
    image-rendering: pixelated;
}
:where([data-page="qr"]) .qr-preview code {
    max-width: 100%;
    overflow-wrap: anywhere;
    text-align: center;
    font: var(--font-size-micro) var(--font-family-mono);
}
@media (max-width: 650px) {
    :where([data-page="qr"]) .qr-layout {
        grid-template-columns: 1fr;
    }
}
`;
