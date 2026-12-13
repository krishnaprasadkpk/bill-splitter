# Bill Splitter: Design Handoff

Hand-off from the UI mockups to the React app. Read this together with
[PROJECT_OVERVIEW.md](PROJECT_OVERVIEW.md) (calculation rules) and the
[UI design brief](UI_DESIGN_BRIEF.md). Where this file and the screenshots disagree, this file
wins.

Stack: React, CSS Modules, CSS custom properties (tokens in `src/index.css`). Font: Plus Jakarta
Sans (self-hosted with Fontsource). Icons from Lucide (simple stroke icons, 24 px, 2 px stroke,
round caps).

## 1. Build approach

- **One responsive layout, not two designs.** Same screens and components on every device. Only
  the page container changes with width.
- **Under 900 px (phone):** single column. The primary action bar is sticky at the bottom.
- **900 px and up (desktop):** the same screen centered in a column about 640 px wide. The sticky
  bottom bar becomes a normal button at the end of the content.
- **Two screens get a second column on desktop (CSS grid):**
  - **Assign items:** main column = item cards, side column (360 px, sticky) = live split.
  - **Settle up:** main column = friend list, side column = large QR for the selected friend.
- On phones the side column collapses into the page (live split into the bottom bar, QR into the
  friend's card).
- One media query: `@media (min-width: 900px)`.
- Design frames: phone 390 × 844 (check 360 × 800), desktop 1280.

## 2. Design tokens

Defined in `src/index.css`.

| Token                 | Light                                   | Use                                             |
| --------------------- | --------------------------------------- | ----------------------------------------------- |
| `--bg`                | `#FBF8F3`                               | Page background                                 |
| `--surface`           | `#FFFFFF`                               | Cards                                           |
| `--text`              | `#1B1B1F`                               | Text                                            |
| `--muted`             | `#5F5B66`                               | Captions, hints                                 |
| `--border`            | `#E7E1D8`                               | Card outlines, progress track                   |
| `--border-strong`     | `#CFC7BB`                               | Inputs, secondary buttons, unselected chips     |
| `--accent`            | `#0B6B57`                               | Primary actions, hero card                      |
| `--on-accent`         | `#FFFFFF`                               | Text on accent                                  |
| `--accent-soft`       | `#E3F2EE`                               | Success banners, selected group chip            |
| `--accent-soft-text`  | `#0A4F40`                               | Text on accent-soft                             |
| `--neutral-soft`      | `#F3EEE6`                               | Neutral chips, payer row                        |
| `--neutral-soft-text` | `#4A4650`                               | Text on neutral-soft                            |
| `--warning-bg`        | `#FFF1D6`                               | Pending chips                                   |
| `--warning-text`      | `#7A4A00`                               | Text on warning-bg                              |
| `--warning-border`    | `#B45309`                               | Unassigned item outline                         |
| `--warning-card-bg`   | `#FFF8EC`                               | Unassigned item background                      |
| `--warning-card-text` | `#8A4B00`                               | Unassigned item hint                            |
| `--disabled-bg`       | `#CFC7BB`                               | Disabled primary button                         |
| `--disabled-text`     | `#4A4650`                               | Disabled primary button label                   |
| `--danger`            | `#B3261E`                               | Errors (proposed; not drawn in the mockups yet) |
| `--avatar-1` … `-4`   | `#B4432A` `#1F6FB2` `#7A3FA0` `#8A6100` | Avatar palette, white initials                  |

- **Radius:** card 16, hero 20, button 14, pill 22, chip 20.
- **Spacing:** 4-based (4, 8, 12, 16, 20, 24), screen padding 20.
- **Touch targets:** 44 minimum, primary 48.
- **Elevation:** none. Cards use a 1 px `--border` outline on `--surface`. No shadows.
- **Dark mode:** required but not designed yet. The same token names are redefined under
  `@media (prefers-color-scheme: dark)`. QR codes always stay dark on white.
- `body` uses `font-variant-numeric: tabular-nums` so all amounts align.

**Type scale** (Plus Jakarta Sans, weights 500, 600, 700, 800):

| Role                       | Size / weight                            |
| -------------------------- | ---------------------------------------- |
| Display amount (hero)      | 40 / 800                                 |
| Live split total (desktop) | 36 / 800                                 |
| Page title (h1)            | 28 / 800 (30 on Home, 32 on desktop)     |
| Card amount (per person)   | 22 / 700                                 |
| Item price, row amount     | 18 / 700                                 |
| Body, button label         | 16 / 700 (buttons), 15–16 / 500–700 body |
| Caption, hint              | 13 / 500                                 |
| Chip, badge                | 12 / 700                                 |

## 3. Components and states

Build these as small reusable components. Every one needs default, focus, pressed, disabled, and
(where relevant) error states.

| Component               | Spec                                                                                                                                                                                                  |
| ----------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Button, primary**     | Height 48, full width, radius 14, `--accent` bg, `--on-accent` text, 16/700. Disabled: `--disabled-bg` with `--disabled-text`, and the label says what to do next ("Assign Masala soda to continue"). |
| **Button, on-accent**   | White bg, `--accent` text, used inside the green hero card.                                                                                                                                           |
| **Button, secondary**   | Height 44, white bg, 1.5 px `--border-strong`, 14/700.                                                                                                                                                |
| **Text button**         | Height 44, no border, `--accent` text, 15/700 ("+ Add a missed line").                                                                                                                                |
| **Dashed add**          | Height 44–52, 1.5 px dashed `#9A9288`, `--accent` text ("+ Add item", "+ New").                                                                                                                       |
| **Avatar**              | Circle, initials 13/700, white text on a palette colour. Size 32 by default. Stack with `margin-left: -8px` and a 2 px white ring. The same person keeps the same colour on every screen.             |
| **Person chip**         | Height 44, pill. Selected: filled with the person's colour, white text, with a "✓ " prefix (so selection does not rely on colour). Unselected: white, 1.5 px `--border-strong`.                       |
| **Group chip**          | Height 44, pill. Selected: `--accent-soft` bg, 2 px `--accent` border, "✓ Name · N".                                                                                                                  |
| **Card**                | `--surface`, 1 px `--border`, radius 16, padding 12–14.                                                                                                                                               |
| **Item card**           | Name (bold) + price (18/700) on one row; assigned avatars or person chips below. Unassigned: 2 px `--warning-border`, `--warning-card-bg`, hint "⚠ Tap who had this".                                 |
| **Scan line row**       | Native checkbox (24 px, `accent-color: var(--accent)`) in a label at least 52 px tall, name, type chip (Item, Tax, Charge, Tip, Fee, Discount), price right-aligned.                                  |
| **Person summary card** | Avatar, name, amount 22/700, caption "Items ₹350.00 · GST ₹31.50 · Service ₹31.00". Payer row uses `--neutral-soft` and says "paid the bill".                                                         |
| **Hero amount card**    | `--accent` bg, radius 20, padding 18, "Alice gets back" + 40/800 amount, and an inner line "✓ Shares add up to the bill total of ₹X".                                                                 |
| **Total check banner**  | Match: `--accent-soft` bg, `--accent-soft-text`, "✓ Matches the bill total of ₹374.00". Mismatch: warning colours with the difference amount.                                                         |
| **Status chip**         | Pill, 12/700, always icon + text: "✓ Received" (accent-soft), "◔ Pending" (warning), "↓ You get back" / "↑ You owe" / "✓ All settled" on group cards. Add Reported, Confirmed, Disputed later.        |
| **Progress bar**        | 8 px, radius 4, track `--border`, fill `--accent`, with a text label above ("Received ₹412.50 of ₹930.00").                                                                                           |
| **QR card**             | 200 px white square, always dark on white even in dark mode; caption "Carol scans this to pay ₹262.50 to Alice (alice@okaxis)"; buttons "Copy details" and "Mark ₹262.50 received".                   |
| **Sticky action bar**   | White, top border 1 px, padding 12 20 28, holds the primary button (and optionally the running total).                                                                                                |
| **Bottom tab bar**      | Home, Groups, Activity, Profile. Min height 48, 11/600 labels, active tab in `--accent`.                                                                                                              |
| **Money input**         | ₹ prefix, numeric keyboard, right-aligned, 52 px tall, 1.5 px `--border-strong`, radius 14.                                                                                                           |

## 4. Screens

| #   | Screen                  | Contents                                                                                                                                                                                                                                                           |
| --- | ----------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| 1   | **Home** (first screen) | Wordmark and tagline. Green card "Scan a bill" (primary), with "or split equally" and "Add items by hand". "Your groups" row, "Recent splits" with status chips. Reassurance line about UPI. Tab bar.                                                              |
| 2   | **Scan: check lines**   | Total-check banner, scanned lines with include checkbox, type chip and price, "+ Add a missed line", "Show photo", primary "Add 6 lines to the bill".                                                                                                              |
| 3   | **Who's splitting**     | Group chips, member list with ticks (untick anyone absent), "Add someone not in the group" field, "Who paid the bill?" line, primary "Continue with N people".                                                                                                     |
| 4   | **Assign items**        | Progress bar, item cards with person chips, unassigned warning, "+ Add item", sticky bar with avatar stack, "Bill ₹980.00 · ₹360.00 left" and a primary button that is disabled until everything is assigned. Desktop: two columns with a sticky live-split panel. |
| 5   | **Summary**             | Hero card with what the payer gets back, a person summary card for each friend, payer row, primary "Settle up with UPI".                                                                                                                                           |
| 6   | **Settle up**           | Progress bar, per-friend status chip, QR card for the selected friend, "Copy details", "Mark ₹X received".                                                                                                                                                         |
| 7   | **Groups list**         | Group cards with member avatars and balance chip, "+ New group", tab bar.                                                                                                                                                                                          |
| 8   | **New group**           | Name field, member list with × to remove, "Add a member by name", "Share invite link", "Create group".                                                                                                                                                             |

Flow: Home → Scan → Check lines → Who's splitting → Assign items → Summary → Settle up. Group
screens branch off Home and the Groups tab. A guest can do the whole flow without logging in.

## 5. Rules that must not be broken

- **Money:** Indian grouping with two decimals (₹1,23,456.50), tabular figures, amounts up to
  ₹10,00,000. Shares always add up to the bill total.
- **Never imply the app verified a payment.** No "Payment successful". The payer marks money as
  received. Never ask for a UPI PIN or bank details.
- **Status never relies on colour alone:** always an icon or text with it.
- **Touch targets:** at least 44 × 44 px; primary action 48 px; primary actions in the bottom half
  of the screen.
- **Contrast:** text at least 4.5:1 (WCAG 2.2 AA). Use real `<button>`, `<label>` + `<input>`,
  `<a>` elements, `aria-label` on icon-only buttons, and label the QR with recipient and amount.
- **Long content:** names up to about 30 characters, item names up to about 60, 20 friends, 40
  items. Text wraps or truncates, never overlaps.
- **Motion:** short (under 250 ms) and respect `prefers-reduced-motion`.
- **QR code:** at least 200 px, always dark on white.

## 6. Not designed yet

Add friends and "Who paid?" step, split-mode choice (equally / custom / by items), custom-amount
"remaining" meter, taxes and discounts screen, scan camera, crop, reading, mismatch and offline
states, group detail, join group, request detail and pay sheet, notifications, dark mode, error
states, empty states, "everyone has paid" celebration, extra avatar colours, full-screen QR.

Until these are designed, the app builds them from the same tokens and components.
