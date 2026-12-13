# Bill Splitter: UI Design Brief

A design brief for redesigning the Bill Splitter interface. It explains what the product does, who
uses it, every screen and state that exists today, the screens planned next, and what a design
handoff should contain. For calculation rules and the full product specification, see
[PROJECT_OVERVIEW.md](PROJECT_OVERVIEW.md).

## 1. The product in one minute

Friends eat out, one person pays the whole bill, and everyone else pays that person back. Bill
Splitter works out exactly who owes what and helps them pay over UPI.

- **Input:** friends, who paid, and the bill. The bill is entered as a total, as custom amounts, or
  item by item (typed in or scanned from a photo with AI).
- **Output:** each friend's share with a breakdown, and how much they owe the payer.
- **Settle:** each friend gets a UPI QR for their exact amount. The payer marks payments received.
- **Money rules:** all amounts are exact to the paisa, and shares always add up to the bill total.
  Taxes, service charges, tips, fees and discounts can be split by item cost or equally.
- **Trust rule:** the app never handles money or UPI PINs. Payments happen in the user's UPI app.
  The app cannot see whether a payment happened.

**Platform:** a mobile-first web app (React), used mostly on phones, often at the restaurant table,
one-handed, in a noisy and hurried setting. Desktop must work but is secondary.

**Audience:** young Indian friend groups, colleagues and roommates. They know GPay, PhonePe,
Paytm, Swiggy and Zomato, so those apps shape expectations of speed and polish.

## 2. Why the current UI feels like a Google Form

The current screen is one long page of stacked cards: Friends, Split, Summary, Settle up.

| Problem                         | What the user experiences                                                                       |
| ------------------------------- | ----------------------------------------------------------------------------------------------- |
| Everything is on one page       | Long scrolling; no sense of "where am I" or "what's next".                                      |
| Plain form controls             | Radio buttons, dropdowns and text boxes look like a survey, not an app.                         |
| No visual hierarchy             | The most important number (what each person owes) looks the same as every label.                |
| People are just text            | Friends have no avatar or colour, so it's hard to scan "who had what".                          |
| Results are a table             | The summary is a dense table instead of something glanceable and shareable.                     |
| Problems are listed, not guided | "Finish these to see the split:" lists errors instead of leading the user to the next step.     |
| No feedback or delight          | Adding an item, matching the bill total, or everyone settling up has no moment of satisfaction. |
| No identity                     | No logo, illustration, colour personality or typography beyond the system font and one green.   |

## 3. Design goals

1. **Fast at the table:** a typical bill split in under 60 seconds, mostly with taps rather than
   typing.
2. **Always show the answer:** the running "who owes what" should be visible or one tap away at
   every step, not only at the bottom of the page.
3. **People first:** friends shown as avatars or chips with colours, used consistently everywhere.
4. **Trustworthy money:** amounts are large, aligned and formatted the Indian way (₹1,23,456.50).
   The "matches the bill total" check is prominent and reassuring.
5. **Guided, not blocked:** show the next action ("Tick who had Paneer tikka") instead of an error
   list.
6. **Accessible:** WCAG 2.2 AA contrast, 44×44 px touch targets, works with screen readers and
   large text, and doesn't rely on colour alone.
7. **Light and dark mode** from the start.

## 4. Users and key scenarios

| Who          | Scenario                                                                                      |
| ------------ | --------------------------------------------------------------------------------------------- |
| Payer        | Paid ₹3,740 for 4 people. Wants to split equally in 10 seconds and show everyone a QR to pay. |
| Payer        | Itemised dinner: scans the bill, ticks who had what, shares the result.                       |
| Friend       | Wants to see why they owe ₹612 (their items plus their share of GST and service charge).      |
| Friend later | Gets a split request on their own phone, taps Pay, the UPI app opens, then taps "I paid".     |
| Payer later  | Sees who has paid, confirms received payments, and nudges anyone still pending.               |

## 5. Screens today (single bill, single phone)

Today the app runs on the payer's phone with no login, and all screens are sections of one page.
The redesign can turn these into steps, tabs or sheets. The flow is yours to decide.

```mermaid
flowchart LR
  A[Add friends] --> B[Who paid?]
  B --> C{How to split?}
  C -->|Equally| D[Enter total]
  C -->|Custom| E[Amount per person]
  C -->|By items| F[Scan bill or add items]
  F --> G[Tick who had each item]
  G --> H[Taxes, charges, discounts]
  D --> I[Summary]
  E --> I
  H --> I
  I --> J[Settle up: QR per friend]
```

### 5.1 Friends and payer

- **Shows:** list of friends (name, remove button) and the payer.
- **Actions:**
  - Add a friend by name (Enter or "Add friend").
  - Remove a friend.
  - Choose "Who paid the bill?" (defaults to the first friend).
- **States:**
  - Empty: "No friends added yet."
  - Removing the payer clears the payer choice and asks again.
- **Rules:** names can repeat (each friend has a hidden unique ID). Typically 2–10 people; the
  design must handle 20.
- **Ideas:** coloured initials avatars; a crown or "Paid" badge on the payer; quick-add recent
  friends (with accounts).

### 5.2 Choose how to split

Three modes:

| Mode           | Hint today                   | What the user enters                                  |
| -------------- | ---------------------------- | ----------------------------------------------------- |
| Equally        | "Everyone pays the same"     | Bill total (including tax and tip)                    |
| Custom amounts | "Type what each person pays" | Bill total plus an amount per person; must add up     |
| By items       | "Pay for what you ate"       | Items, who had each, and taxes, charges and discounts |

- **Custom mode feedback:**
  - "₹120.00 of the total is not assigned yet."
  - "Amounts are more than the total by ₹50.00."
- **Ideas:** a segmented control or three large tiles; a live "remaining to assign" meter in custom
  mode.

### 5.3 Items and "who had it" (By items)

- **Each item has:**
  - Name (placeholder "e.g. Paneer tikka") and price.
  - Who had it: a tick per friend.
  - Portions per friend (×1 to ×5). If Bob had 2 portions and Alice 1, Bob pays two-thirds.
  - Remove item.
- **Actions:** "+ Add item". Typical bills have 3–15 items; large bills have 40.
- **Feedback:** "Choose who shared Biryani." and "Enter a valid price for Item 3."
- **Ideas:**
  - Avatar chips per item, tapped to toggle; a long press or stepper for portions.
  - "Everyone" and "Split between…" shortcuts.
  - Unassigned items highlighted.
  - Assign by person: pick Bob, then tap everything Bob had.

### 5.4 Taxes, charges and discounts (By items)

- **Types:** GST/Tax, Service charge, Tip, Fee (e.g. round off), Discount (subtracted).
- **Each has:** label, amount, and split rule: "By item cost" (proportional) or "Equally".
  - Default for all types is Equally.
- **Feedback:**
  - "Discounts cannot be more than the item total."
  - "Bob's share would be below ₹0. Reduce the discount or split it by item cost."
- **Ideas:** a compact list with a toggle for the split rule; explain the split rule with a tiny
  illustration.

### 5.5 Scan a bill photo (By items)

A multi-step mini flow:

1. **Start:** button "📷 Scan a bill photo" with a tip: "For best results, lay the bill flat in
   good light… The cropped photo is sent to Google Gemini…"
2. **Frame the bill:** crop the photo to the bill area (confirm or cancel).
3. **Reading:** "Reading the bill…" (AI, no percentage). If the AI is busy, the app falls back to
   the offline reader: "AI reader unavailable, reading offline… 42%". Cancel is available.
4. **Review lines:**
   - **Each line has:** an include tick, name, type (Item, Tax, Service charge, Tip, Fee, Discount)
     and price.
   - **Total check:**
     - ✓ "Matches the bill total of ₹374.00."
     - Or: "Scanned lines add up to ₹354.00, but the bill says ₹374.00 (difference ₹20.00). Look
       for missed or misread lines."
   - **Offline warning:** "The AI reader was busy, so this was read offline and probably has
     mistakes…"
   - **Other parts:** "+ Add a missed line", "Show the photo", "Add 6 lines to the bill", Cancel.
5. **Done:** "Added 4 items from the bill. Now tick who had each one."

- **Errors:**
  - Not an image: "Choose a photo of the bill (JPG or PNG)."
  - Not a bill: "This photo does not look like a bill. Try another photo."
  - Failure: "Could not read the photo. Check your internet connection and try again."
  - No prices found: "No prices were found. Try a sharper, well-lit photo…"
- **Ideas:**
  - A full-screen camera-style capture.
  - A scanning animation.
  - Review as cards with confidence highlights.
  - Side-by-side photo and lines on larger screens.

### 5.6 Summary

- **Shows per friend:**
  - Name.
  - Breakdown ("Items ₹300.00 · CGST ₹7.50 · Service charge ₹15.00").
  - Share.
  - "Pays Alice ₹400.00", or "Paid the bill" for the payer.
- **Totals:** bill total, and "Alice gets back ₹800.00 in total."
- **Not ready:** "Finish these to see the split:" followed by the problems list (see the copy
  library in §8).
- **Ideas:**
  - Per-person cards with a big amount.
  - Expandable breakdown.
  - A sticky bottom bar such as "Bob ₹400 · Carol ₹400".
  - A share image for WhatsApp.

### 5.7 Settle up

Shown when the split is valid and the payer is owed money.

- **Payer's UPI ID field:** placeholder `name@bank`.
  - Invalid: "Enter a UPI ID like name@okaxis or 9876543210@ybl."
  - Empty: "Add it to get a UPI QR code for each friend."
- **Progress:** "Received ₹400.00 of ₹800.00".
- **Per friend:**
  - Name and amount.
  - "Show QR code": the QR encodes the payer's UPI ID, the amount and the bill title.
    - Caption: "Bob scans this to pay ₹400.00 to Alice (alice@okaxis)."
  - "Copy details" (feedback "Copied").
  - "Mark ₹400.00 as received".
  - Once received: "✓ Received" with Undo.
  - If the bill changed after marking: "Marked ₹400.00 as received, but the bill changed and Bob
    now owes ₹500.00." with re-mark and Undo.
- **Constraints:**
  - The QR must stay dark on white, even in dark mode, at least about 200 px.
  - Never imply that the app verified a payment.
- **Ideas:**
  - Status chips (Pending, Received).
  - Tap a friend to open a full-screen QR, sized for showing across the table.
  - A celebration when everyone has paid.

## 6. Planned screens (accounts, groups and split requests)

Next phases add login and multi-phone use. The redesign should leave room for these.

```mermaid
flowchart LR
  L[Sign up / Log in] --> P[Profile: name + UPI ID]
  P --> H[Home]
  H --> G[Groups]
  G --> GD[Group detail]
  GD --> N[New split request]
  N --> R[Request detail - payer view]
  H --> O[You owe - friend view]
  O --> PAY[Pay sheet]
  PAY --> IP[I paid]
  IP --> R
```

| Screen            | Purpose and content                                                                                                                                     |
| ----------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Welcome           | What the app does and a sign up / log in entry. The guest "Quick split" (today's flow) remains available.                                               |
| Sign up / Log in  | Email and password (Google sign-in later). Errors: wrong password, email taken, weak password.                                                          |
| Profile           | Display name and receiving UPI ID (validated). Explain that the UPI ID is shown to group members.                                                       |
| Home              | Summary: "You owe ₹612" and "You get back ₹1,200", recent requests, and quick actions (New split, Scan bill).                                           |
| Groups list       | Groups with member avatars and your balance in each. Create group.                                                                                      |
| Group detail      | Members, an invite link to share, the group's requests and their statuses, and "New split request".                                                     |
| Join group        | Opened from an invite link: group name, members, Join.                                                                                                  |
| New split request | Today's bill flow, with friends picked from the group. Ends with "Send request".                                                                        |
| Request detail    | **Payer:** each member's amount and status (Pending → Reported paid → Confirmed), Confirm and Remind. **Member:** their own breakdown and Pay.          |
| Pay sheet         | Recipient name and UPI ID, amount, a "Pay with UPI app" button (opens GPay, PhonePe and others on their own phone), QR fallback, copy UPI ID, "I paid". |
| Notifications     | "Alice requested ₹400 for Dinner at Paragon", "Bob says he paid ₹400. Confirm?" (in-app first, push later).                                             |

**Payment status model** (design a badge for each):

| Status    | Meaning                                            | Who changes it |
| --------- | -------------------------------------------------- | -------------- |
| Pending   | Request sent, nothing reported                     | (start)        |
| Reported  | The friend tapped "I paid", not yet confirmed      | The friend     |
| Confirmed | The payer confirmed the money arrived              | The payer      |
| Disputed  | The payer says it hasn't arrived (optional, later) | The payer      |

## 7. Component inventory

Building blocks to design, each with states (default, focus, pressed, disabled, error, and dark
mode):

- **Buttons:** primary, secondary, text/link, danger, icon button, floating action button
  (optional).
- **Inputs:** text, money input (₹ prefix, numeric keyboard, right-aligned), UPI ID input, password
  input.
- **Segmented control or mode tiles** (split mode).
- **Avatar:** initials and colour; sizes small, medium, large; avatar stack for groups.
- **Friend chip:** toggleable, with an optional portion count (×2).
- **Item row/card:** name, price, assigned avatars, unassigned warning.
- **Charge row:** type icon, amount, split-rule toggle.
- **Amount display:** large and small; positive (gets back) vs negative (owes).
- **Person summary card:** avatar, share, owes, expandable breakdown.
- **Status badge:** Pending, Reported, Received/Confirmed, Bill changed.
- **QR card:** QR, recipient, amount, caption; full-screen variant.
- **Bottom sheet / modal:** pay sheet, scan review, confirmations.
- **Progress:** step indicator (if using a wizard), scan progress, "received X of Y" bar.
- **Alerts:** info, success (total matches), warning (offline read, bill changed), error.
- **Toast:** "Copied", "Added 4 items".
- **Empty states:** no friends, no items, no groups, all settled (celebration).
- **Navigation (planned):** bottom tab bar (Home, Groups, Activity, Profile) and top app bar with
  back.

## 8. Copy library (current messages)

Wording can be improved, but the meaning must stay the same.

- Add at least one friend.
- Choose who paid the bill.
- Enter the bill total.
- Enter a valid bill total, for example 1200 or 1200.50.
- The bill total must be more than ₹0.
- Enter a valid amount for {friend}.
- {amount} of the total is not assigned yet.
- Amounts are more than the total by {amount}.
- Add at least one item.
- Enter a valid price for {item}.
- Choose who shared {item}.
- Discounts cannot be more than the item total.
- {charge} is split by item cost, but no items cost anything. Split it equally instead.
- {friend}'s share would be below ₹0. Reduce the discount or split it by item cost.
- Enter a UPI ID like name@okaxis or 9876543210@ybl.

## 9. Constraints and rules

- **Viewport:** design at 360×800 first (common Android), check 390×844 (iPhone) and a 1280-wide
  desktop. The content column is about 640 px max on desktop.
- **Touch targets:** at least 44×44 px. Primary actions should be reachable by a thumb (bottom half).
- **Numbers:**
  - Indian grouping (₹1,23,456.50) with two decimals.
  - Tabular figures so amounts line up.
  - Amounts can reach ₹10,00,000.
- **Long content:** names up to about 30 characters, item names up to about 60 characters, 20
  friends, 40 items. Text must wrap or truncate gracefully.
- **Colour:** WCAG AA contrast (4.5:1 for text). Status must not rely on colour alone; add an icon
  or text.
- **Dark mode:** required. QR codes stay dark on white.
- **Motion:** subtle and short (under 250 ms); respect "reduce motion".
- **Privacy:** don't show UPI IDs or amounts in notifications on the lock screen (later).
- **Payments:** never ask for a UPI PIN or bank details; never show "Payment successful" unless the
  payer confirmed.
- **Tech:** React with CSS Modules and CSS custom properties (design tokens). Any font must be
  freely licensed (for example from Google Fonts). Icons should come from an open icon set (for
  example Lucide or Material Symbols).

## 10. What to hand off

So the design can be built accurately:

1. **Figma (or similar) frames** for every screen in §5 (and §6 if designed), at 360 px wide, light
   and dark.
2. **Each state:** empty, filled, error, loading, success.
3. **Design tokens** (these map directly to `src/index.css`):
   - Colours: background, surface, text, muted, border, accent, on-accent, success, warning,
     danger, plus avatar palette (8–10 colours).
   - Type scale: font family, sizes and weights for display amount, title, body and caption.
   - Spacing scale, radius scale, shadows/elevation.
4. **Components** from §7 with their variants and states.
5. **A clickable prototype** of the main flow (optional but helpful): add friends → by items → scan
   → assign → summary → settle.
6. **Notes** on anything unusual: animations, gestures (long press, swipe), what is sticky.

## 11. Inspiration to look at

- **Splitwise:** groups, balances, and "settle up".
- **GPay "Split expense":** request flow and status per person.
- **Tricount / Splid:** quick, friendly expense entry.
- **Swiggy / Zomato bill screens:** familiar Indian bill breakdown (item total, taxes, charges).
- **CRED / Jupiter:** polished money presentation in Indian fintech.

Use them for patterns, not copies. The app's own identity (name, colour, illustration style) is
open.
