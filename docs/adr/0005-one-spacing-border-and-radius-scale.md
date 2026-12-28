# One spacing, border and radius scale

An audit of the web app found three page-card variants that differed only in padding (`section` 28px, `content` 22px, `panel` 20px), so cards stacked on one page had different left edges. Borders used `neutral-200` and `neutral-300` beside the `border` and `input` tokens, which are nearly the same grays. About 50 paddings and gaps sat between grid steps (`px-5.5`, `mx-2.25`, `gap-4.5`), and the `icon` button was 4px shorter than the default button next to it.

We keep one value per job, so a reader never has to wonder whether a difference means something.

## Rules

- **Spacing** uses the 4px grid: `0.5`–`2.5` in half-steps, `3`–`6`, then even steps.
- **Page cards** share the inset `p-4 sm:p-5` (`Card variant="panel"`). Full-bleed tables and lists use `variant="flush"` with cells at `px-4 sm:px-5` or `px-5`, so their text starts on the same edge.
- **Distance shows grouping**: `gap-3` between rows of one list, `gap-4` inside a card, `gap-6` or more between page sections.
- **Borders**: the default color divides and frames; `border-input` outlines a control or an index marker. Colored borders mean a state (selected, correct, wrong, warning). Text that cannot be clicked does not get a button-like box.
- **Radius** follows nesting: `xs` checkbox, `sm` chip, `md` control, `lg` box inside a card, `xl` page card, `2xl` modal or sheet, `full` pill.
- **Control heights** come in pairs: `xs`/`icon-xs` 32px, `sm`/`icon-sm`/inputs 36px, `default`/`icon`/`SelectTrigger size="lg"` 40px. Controls in one row share a height.
- **Focus** is a 3px `ring/50` on controls and a 2px ring on inline text links and small handles.

## Consequences

- `design-tokens/on-scale` (`tooling/lint/design-tokens.mjs`) rejects off-grid spacing, the duplicate grays and arbitrary radii. A deliberate optical correction disables it on that line with the reason.
- `components/tiptap` is exempt, as it is from the other design rules.
