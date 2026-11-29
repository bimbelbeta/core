# shadcn/ui and ui-sdk coexist behind `components/ui`

The web app's primitives are shadcn/ui components built on `radix-ui`. Radix has no searchable, nested, checkable menu, which the admin filter (Linear-style: a Filter button, one submenu per field, checkbox items, removable chips) needs. We adopted ui-sdk (`@ui-sdk/react`, Vercel Labs) for behaviours shadcn does not cover, and decided the two libraries live together rather than migrating everything at once.

## Considered Options

- **Hand-build the menu on Radix `DropdownMenu`.** Radix supports submenus and checkbox items, but every new behaviour (search inside a list, async options, multi-select chips) would be built and maintained by us.
- **Migrate every primitive to ui-sdk now.** One library, but a rewrite of ~40 working components for no user-visible gain, onto a beta release.
- **Add ui-sdk for new behaviours and keep shadcn where it works** (chosen). The first consumer is `FilterMenu`.

## Rules

- **Only `components/ui` imports a component library.** Pages, routes and feature components import primitives from `@/components/ui/*`, never `radix-ui` or `@ui-sdk/*`. Oxlint enforces this with `no-restricted-imports`; `components/ui` and the vendored tiptap folders are exempt.
- **A primitive's API does not reveal its library.** `FilterMenu` takes `fields` and `onValueChange`, not ui-sdk parts. Swapping a primitive's implementation from Radix to ui-sdk must not change its callers.
- **New behaviour that shadcn lacks goes to ui-sdk.** A component shadcn already covers stays on Radix until a migration ticket replaces it, one primitive per change, with its API unchanged.
- **Styling stays ours.** ui-sdk ships unstyled; wrappers style its parts with our theme tokens through `className` and its `data-*` state attributes (`data-highlighted`, `data-checked`, `data-closed`). We do not import `@ui-sdk/core/web.css`.
- **The version is pinned exactly.** ui-sdk is in beta (`0.1.0-beta.20`), so `apps/web/package.json` pins it without a range, and an upgrade is its own change, checked in the browser.

## Consequences

- The bundle carries two headless libraries until migration finishes. Each primitive is tree-shaken by its own entry (`@ui-sdk/react/menu`), so the cost is per component used.
- Two primitives can implement the same pattern differently for a while, for example Radix `DropdownMenu` and ui-sdk `Menu`. The migration ticket lists which primitives move and in what order.
- ui-sdk `Menu` has no search field inside a menu. Filters with long option lists need a `Popover` or `Combobox` variant of `FilterMenu` when that need appears.
