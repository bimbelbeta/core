# Typography and icon roles

Titles of student pages ran from 16px to 36px, and heading variants were numbered (`subtitle1`–`subtitle4`), so nothing told an author which one to pick. The "Kembali" arrow alone came in two sizes and two weights.

## Rules

- **Typography variants are named by job.** `page` is the one title of a page, `section` a heading between page blocks or the name on a large list card, `card` the heading inside a card, `item` the name of one thing in a list, `metric` a number. Admin shrinks `page` and `section` through `admin-shell`, not through other variants.
- **`hero` and `display`** belong to the landing and login pages.
- **Headings inside rich text** run 20/18/16px on a 16px base, so written content never outranks the page title.
- **Icons in a button are 16px and bold.** `Button` sets both, so call sites pass neither. Links styled as buttons without `Button` follow the same values by hand.
- **Icons elsewhere are regular**, except below 16px, where bold keeps the stroke visible. `fill` marks a state or a badge.
- **An icon means one thing.** A warning sign appears only when something is wrong, a tray marks an empty list, `→` moves within the app, and `↗` leaves the current area.

## Consequences

- The menu button in the mobile header keeps a 24px glyph, because it has no frame or label. The floating Admin shortcut keeps its own icon treatment.
