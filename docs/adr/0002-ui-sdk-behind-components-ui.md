# ui-sdk is the only component library, behind `components/ui`

The web app's primitives started as shadcn/ui components on `radix-ui`, with ui-sdk (`@ui-sdk/react`, Vercel Labs) added for behaviour Radix lacked, first the admin `FilterMenu`. Running two headless libraries meant two implementations of the same patterns (Radix `DropdownMenu` beside ui-sdk `Menu`) and kept hand-written behaviour around for what neither covered: drag-to-reorder on `motion`, debounced search clears, tag key handling, a measured nav highlight, pending delete dialogs. We moved every primitive to ui-sdk and deleted `radix-ui`, `motion`, `react-day-picker`, `sonner` and `tw-animate-css`.

## Considered Options

- **Keep both libraries, migrate one primitive per change.** Low risk per change, but the two-library state had no end date and the hand-written behaviour stayed.
- **Migrate everything to ui-sdk, including behaviour we wrote ourselves** (chosen). One library, and its behaviours (pending Close actions, InputClear, Combobox chips, createReorder, NavigationMenuIndicator, DatePicker) replace our code.

## Rules

- **Only `components/ui` imports `@ui-sdk/*`.** Pages, routes and feature components import primitives from `@/components/ui/*`. `bun lint` enforces this with `no-restricted-imports`.
- **Primitives keep app-facing names and our styling.** Wrappers are named for the app (`DropdownMenu`, `Sheet`, `SortableList`) and style ui-sdk parts with our theme tokens through `className` and ui-sdk's `data-*` state attributes. We do not import `@ui-sdk/core/web.css`; `index.css` declares `@layer ui-sdk` first.
- **Composition uses ui-sdk's `render` prop.** A primitive that renders as another element takes `render={<Link />}`; there is no `asChild`.
- **Prefer ui-sdk behaviour over our own.** Before writing a handler, debounce, timer or animation for an interaction, check the ui-sdk docs in `node_modules/@ui-sdk/react/docs`. Async confirmations pass the promise to a Close part's `action`; popups, panels and toasts animate with `data-starting-style` / `data-ending-style` and ui-sdk's CSS variables.
- **Decoration is CSS.** Entrance animations that are not tied to a behaviour use the keyframe tokens in `index.css` (`animate-rise`, `animate-slide-in`, `animate-pop`), not a JavaScript animation library.
- **The version is pinned exactly.** ui-sdk is in beta, so `apps/web/package.json` pins it without a range, and an upgrade is its own change, checked in the browser.

## Consequences

- One headless library in the bundle, tree-shaken per entry (`@ui-sdk/react/menu`).
- Popups render in the browser's top layer, in place. Their events bubble through the surrounding React tree and DOM, and parent selectors such as `space-y-*` also match open content, so keep popups outside clickable rows and spacing utilities.
- ui-sdk is beta; an upgrade can change part names or attributes and needs a browser pass over the primitives.
- Form controls (`Field`, `Input`, `Textarea`, `NumberInput`, `FileInput`), navigation (`NavigationMenuIndicator`), toolbars (`Toolbar`), steppers (`Stepper`), and imperative confirmations (`createConfirm`) all wrap `@ui-sdk/react` behind `components/ui`.
