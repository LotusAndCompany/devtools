export const codeArea =
    "code-area font-(family-name:--font-family-mono)! min-h-(--code-area-min-height) [tab-size:2]";
export const toolPage =
    "max-w-(--content-max-width) min-h-full box-border mx-auto my-0 px-(--space-24) pt-(--space-24) pb-(--space-28) [&>.input-card+.input-card]:mt-(--space-12) [@media(520px<=width<=900px)]:px-(--space-16) [@media(520px<=width<=900px)]:pt-(--space-20) [@media(520px<=width<=900px)]:pb-(--space-24) max-[520px]:px-(--space-12) max-[520px]:pt-(--space-16) max-[520px]:pb-(--space-20)";
export const toolCard =
    "input-card [--card-spacing:var(--card-padding)] flex min-w-0 flex-col gap-(--component-gap) border border-border rounded-(--radius-card) bg-card shadow-(--shadow-card)";
export const formGrid =
    "grid grid-cols-[repeat(auto-fit,_minmax(min(100%,_var(--form-grid-min-width)),_1fr))] gap-(--layout-gap)";
export const pairedFields = "grid grid-cols-2 gap-(--layout-gap) max-[650px]:grid-cols-1";
export const actionRow =
    "flex items-center gap-(--control-gap) flex-wrap justify-end mx-0 my-(--space-12) [[data-slot=card]>&]:my-0";
export const toolbarRow =
    "flex items-center gap-(--control-gap) flex-wrap overflow-visible mb-(--space-12) [[data-slot=card-header]&]:mb-0 [&>[data-slot=field]~[data-slot=button]]:self-end [[data-slot=card]>&]:my-0 [&_h2]:flex-auto [&_[data-slot=card-title]]:flex-auto max-[520px]:[&>[data-slot=field]]:flex-[1_1_140px]";
export const twoColumn =
    "grid grid-cols-2 gap-(--layout-gap) [&>[data-slot=field]]:min-w-0 [&_.code-area]:h-[min(54vh,_var(--code-area-responsive-max-height))] max-[650px]:grid-cols-1";
export const buttonRow =
    "flex items-center gap-(--control-gap) flex-wrap overflow-visible mt-(--space-12) [[data-slot=card]>&]:my-0";
export const mutedText = "text-muted-foreground text-(length:--font-size-caption)";
export const emptyState = "min-h-(--empty-state-min-height)";
export const codeInput = "font-(family-name:--font-family-mono)!";
