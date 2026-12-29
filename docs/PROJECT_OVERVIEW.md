# Bill Splitter — Overall Project Document

**Status:** Proposed scope; implementation has not started.  
**Purpose:** Build a useful bill-splitting application while learning React for interviews.  
**Initial platform:** Mobile-friendly web application.  
**Initial currency:** Indian rupees (INR).

## 1. Project Vision

Bill Splitter helps a group of friends calculate who owes what after a shared expense, such as a restaurant visit. Users can enter a bill manually or capture/upload a receipt, assign items to friends, review taxes and other charges, and generate individual settlement amounts with UPI payment options.

**Core journey:** Register a profile with a UPI ID → add friends → enter or scan bill → review details → assign items → calculate shares → pay the receiving friend through a UPI app or payment QR.

The application calculates and explains amounts. It does not hold money, collect UPI PINs, or independently process bank transfers.

## 2. Scope Baseline and Assumptions

### Full target scope

- Friend registration with a display name and receiving UPI ID, editable through their profile.
- Manual total entry with equal or custom-amount splitting.
- Manual item entry with item-based splitting.
- Camera capture and receipt-image upload.
- Receipt text extraction and editable item/charge suggestions.
- Assignment of individual and shared items to friends.
- Allocation of receipt taxes, discounts, tips, and other charges.
- Per-person breakdowns, UPI payment handoff, and amount-specific payment QR codes.
- Local bill history and manual settlement tracking.

### Proposed defaults

- One friend pays the original bill in full. Others reimburse that friend, not the restaurant.
- The payer is included among the friends and receives a consumption share, but does not owe themselves a transfer.
- Each registered friend supplies a display name and receiving UPI ID; stable internal IDs distinguish duplicate names. Any friend can receive reimbursements when they cover a bill.
- The first learning prototype may use local profiles without login. Actual registration and friend profiles shared across devices require authentication and backend storage; local profiles are not real user accounts.
- The first scanning version targets clear, printed English receipts; other languages and handwritten bills are future work.
- All extracted data is reviewed before it becomes a finalized split.
- Bill-level charges are split equally by default and discounts proportionally to item consumption; the user can change the rule for each charge or discount.
- Different item-level tax rates require explicit information; the application will not guess missing tax rules.

### Outside the initial scope

- Direct restaurant checkout, payment custody, or bank-account access.
- Guaranteed compatibility with every UPI app, browser, and operating system.
- Automatically verified peer-to-peer payment status without an appropriate payment-provider integration.
- Multiple original payers, cross-bill debt simplification, recurring expenses, and multicurrency conversion.
- Real-time collaborative editing and production-scale payment integrations. Shared registered profiles are part of the target scope, delivered after the local learning prototype.

## 3. Users and Responsibilities

| User           | Responsibilities                                                                                                                                    |
| -------------- | --------------------------------------------------------------------------------------------------------------------------------------------------- |
| Bill organizer | Creates the bill, adds friends, reviews receipt extraction, assigns items, and confirms the split.                                                  |
| Original payer | Covers the original expense, receives reimbursements at their saved profile UPI ID, and confirms receipt. Usually also the organizer.               |
| Friend         | Registers a profile with a receiving UPI ID, reviews their breakdown, and pays their share through a supported UPI app or by scanning a payment QR. |

In the local-only version, the organizer manages everything on one device. Friends can receive a shared text summary or scan a payment QR. A live shared bill page requires a later backend.

## 4. User Scenarios and Acceptance Tests

### P1 — Register a friend profile

1. Register an account and enter a display name and receiving UPI ID.
2. Review and save the profile; allow the owner to update their UPI ID later.
3. Reference the registered profile when adding the friend to a bill.

**Acceptance:** The selected recipient's saved UPI ID populates new payment requests. Format validation is not presented as UPI ownership verification. In the initial local prototype, this flow is explicitly labeled profile setup rather than authenticated registration.

### P1 — Manually split a total

1. Create a bill with a title, friends, and original payer.
2. Enter the final bill amount.
3. Choose equal split or enter custom amounts for each friend.
4. Review each person's share and reimbursement amount.
5. Open a payment option or share the breakdown.

**Acceptance:** Given a ₹1,200 final total and four friends, including the payer, an equal split assigns ₹300 to each friend. Only the other three friends owe ₹300 each to the payer. Custom amounts must sum to ₹1,200 before finalization.

### P1 — Split according to who consumed each item

1. Enter items, quantities, and line totals.
2. Assign each item to one or more friends.
3. Divide shared items equally or by consumption units.
4. Enter or confirm discounts, taxes, and additional charges.
5. Review and finalize the calculation.

**Acceptance:** Given a ₹600 shared item assigned equally to two friends, each receives ₹300 of its cost. Finalization is blocked if any positive-value item is unassigned.

### P2 — Scan a receipt

1. Capture a receipt using the camera or upload a receipt image.
2. See extraction progress or a recoverable error.
3. Review suggested item names, quantities, line totals, discounts, taxes, and final total.
4. Correct missing or incorrect values and resolve any total mismatch.
5. Assign the reviewed items to friends and continue to the split summary.

**Acceptance:** Given an extracted total that disagrees with the calculated total, the application displays the discrepancy and prevents finalization until it is corrected or an explicit, visible adjustment reconciles it. Camera denial and extraction failure both leave manual entry available.

### P2 — Settle through UPI

1. Load and confirm the receiving friend's name and saved profile UPI ID.
2. Select a friend's outstanding reimbursement.
3. Choose **Pay with UPI** or **Show payment QR**. The QR includes the recipient and this friend's exact outstanding amount.
4. Open a compatible app such as GPay or Paytm, or scan the QR from another device. Verify the recipient and amount, select the funding account, and authorize inside that app.
5. Return to the bill and optionally report payment; the organizer records receipt confirmation manually.

**Acceptance:** Opening a payment link or returning to the website never marks a payment as verified. The payment request contains the selected amount and receiving UPI ID, and these are visible before handoff.

**QR acceptance:** Decoding the QR yields the same recipient, INR amount, and bill reference as the corresponding payment link. Missing recipient details or a zero outstanding balance prevents payment-request generation. A same-device user can use the payment link or copy details instead of scanning their own screen.

### P3 — Revisit a bill

**Acceptance:** Given a locally saved bill, reloading the same browser restores the bill and settlement records. Deleting it removes its locally stored record. The interface explains that this history is not a cloud backup.

## 5. Functional Requirements

| ID      | Requirement                                                                                                                                                                                                                     |
| ------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| REQ-001 | Users can create a bill, add/remove friends, and select one original payer from those friends.                                                                                                                                  |
| REQ-002 | Users can enter a final total and split it equally, including deterministic rounding.                                                                                                                                           |
| REQ-003 | Users can enter custom amounts; finalization requires their sum to equal the final total.                                                                                                                                       |
| REQ-004 | Users can add, edit, and remove items with a name, quantity, and authoritative line total.                                                                                                                                      |
| REQ-005 | Users can assign an item to one or more friends and choose equal shares or positive consumption weights.                                                                                                                        |
| REQ-006 | Users can enter named taxes and charges as fixed amounts or percentages with an explicit calculation base, and enter an explicit bill discount.                                                                                 |
| REQ-007 | Users can capture a receipt or upload a supported image, with manual entry available when camera access is unavailable.                                                                                                         |
| REQ-008 | The application suggests receipt fields and requires review, without treating extraction as guaranteed accurate.                                                                                                                |
| REQ-009 | The application displays arithmetic discrepancies and blocks finalization until all items, allocations, and totals are valid.                                                                                                   |
| REQ-010 | The summary shows each friend's items, discount allocation, charges, final share, and reimbursement due.                                                                                                                        |
| REQ-011 | Users can generate a UPI handoff and payment QR for a nonzero reimbursement, and copy the receiving UPI ID and amount.                                                                                                          |
| REQ-012 | Users can record settlement as unpaid, reported paid, or manually confirmed received, without implying bank verification.                                                                                                       |
| REQ-013 | Users can save, reopen, and delete bills locally and copy/share a text summary.                                                                                                                                                 |
| REQ-014 | Invalid or negative monetary inputs, excessive discounts, missing assignments, and stale references to removed friends are rejected or corrected before finalization.                                                           |
| REQ-015 | Editing a finalized bill creates a new revision, invalidates previous generated payment requests in the UI, and flags existing settlement records for review rather than silently changing them.                                |
| REQ-016 | Each friend can register a profile with a display name and receiving UPI ID; in the shared-account version only the authenticated owner can change their payment details.                                                       |
| REQ-017 | Each nonzero reimbursement offers a UPI link and QR encoding the same recipient and exact outstanding amount, with recipient name, UPI ID, and amount displayed alongside.                                                      |
| REQ-018 | Before generating a new payment request, use the recipient's current profile UPI ID and flag changes for review. Preserve previously recorded payment destinations; warn that old shared links and QR images cannot be revoked. |

## 6. Calculation Rules

### 6.1 Manual-total mode

The entered amount is the final payable total, already including any taxes or charges. Do not add them again. Equal splitting divides this total among all participants. Custom splitting requires exact reconciliation.

### 6.2 Item-based mode

- Treat each line total as the cost of the entire line, not the unit price multiplied again by quantity.
- Allocate a line total equally among selected friends, or proportionally to their entered consumption weights.
- Example: a ₹450 line shared in a 2:1 ratio allocates ₹300 and ₹150.
- A friend's subtotal is the sum of their allocated item costs.

For the default bill-level allocation policy:

**Friend's ratio = friend's item subtotal ÷ total item subtotal.**

**Friend's final share = item subtotal − allocated discount + allocated taxes + allocated other charges + allocated tip + explicit rounding adjustment.**

Allocate each bill-level monetary adjustment using that ratio. This is a cost-sharing policy, not a determination of legal tax liability. Item-specific adjustments, if supported later, apply only to the affected items and participants.

### 6.3 Taxes, charges, and discounts

- Prefer the reviewed monetary amounts printed on the receipt.
- If a user supplies a percentage instead, display and confirm its base: for example, pre-discount subtotal or post-discount subtotal. Compound charges need an explicit base that includes the relevant earlier charges.
- Keep separately listed taxes, such as CGST and SGST, as separate rows. Do not invent a standard GST rate.
- Tax-inclusive item prices must not receive the same tax again. Tax rows must distinguish included amounts from amounts added to the payable total.
- Use a nonnegative fixed amount for the initial bill discount; percentage-discount entry can be added later.
- A service charge and a tip are distinct. Both must be explicit and editable.
- Each adjustment has an allocation rule: **proportional** (by item subtotal) or **equal** (evenly across all participants). Defaults: tax, service charge, tip, and flat fees (delivery, packing) are equal; discounts are proportional. Users can override the rule per adjustment.
- An equal discount that would make any participant's final share negative blocks finalization.
- The sum of discounts cannot exceed the applicable subtotal. A positive charge with a zero allocation base requires an explicit alternative allocation rather than division by zero.
- Show the calculated total, receipt total, and difference. Do not hide discrepancies inside an unexplained adjustment.

### 6.4 Money and rounding

- Store money in integer paise and avoid ordinary floating-point currency arithmetic.
- Allocate each line and adjustment using the largest-remainder method: assign whole paise first, then distribute remaining paise by fractional remainder, breaking ties by stable participant order.
- Every component's allocations must equal its original amount. The sum of all final shares must equal the final bill total exactly.
- Example: ₹100 among three friends becomes ₹33.34, ₹33.33, and ₹33.33.
- The original payer's consumption share is not a receivable. With one original payer, total reimbursements equal the final total minus that payer's share.

### 6.5 Worked example

Assume Alice paid the restaurant, all item prices exclude tax, and the reviewed receipt contains:

| Item              |       Cost | Assignment                                   |
| ----------------- | ---------: | -------------------------------------------- |
| Pizza             |       ₹600 | Alice and Bob equally                        |
| Pasta             |       ₹300 | Carol                                        |
| Drinks            |       ₹300 | Alice, Bob, and Carol equally                |
| **Item subtotal** | **₹1,200** |                                              |
| Bill discount     |      −₹120 | Proportional                                 |
| Tax               |        ₹54 | Receipt amount; 5% of ₹1,080 after discount  |
| Service charge    |        ₹60 | Receipt amount; 5% of ₹1,200 before discount |
| **Final total**   | **₹1,194** |                                              |

| Friend | Items | Discount | Tax | Service charge | Final share | Reimbursement to Alice |
| ------ | ----: | -------: | --: | -------------: | ----------: | ---------------------: |
| Alice  |  ₹400 |     −₹40 | ₹18 |            ₹20 |        ₹398 |                     ₹0 |
| Bob    |  ₹400 |     −₹40 | ₹18 |            ₹20 |        ₹398 |                   ₹398 |
| Carol  |  ₹400 |     −₹40 | ₹18 |            ₹20 |        ₹398 |                   ₹398 |

The service-charge and tax bases above are illustrative, not universal rules. Alice receives ₹796 and personally bears her ₹398 share.

## 7. UPI Integration and Its Limits

The intended experience is **“Pay using an installed compatible UPI app,” not “guaranteed support for every UPI app.”**

- Each friend's profile stores their receiving UPI ID. For a reimbursement, use the original payer's saved ID as the destination; payments go directly through the UPI app, never through a Bill Splitter balance.
- A sender's saved UPI ID cannot force the debit account or authorize a transfer. The sender selects an available funding account and authorizes payment inside their UPI app, which may use a different UPI ID from their profile.
- Generate a standard UPI payment URI carrying payee UPI ID, payee name, INR amount, and a short bill reference where supported.
- A compatible mobile environment may open a UPI app or an app chooser. Behavior varies by OS, browser, installed apps, and payment-app policies.
- Display an amount-specific QR encoding the same payment request as the UPI link. Show the recipient name, UPI ID, amount, and bill reference beside it, and allow downloading or sharing the QR image.
- For example, if Bob owes Alice ₹398, Bob's payment link and QR both request ₹398 to Alice's saved UPI ID. The QR identifies the recipient and amount, not an enforced sender account.
- QR scanning is primarily a cross-device flow. On the same phone, offer open-app and copy-details fallbacks; importing a QR image from the gallery depends on the UPI app.
- The UPI app must display the resolved recipient and actual transfer details for the user to verify. A client-side UPI-ID format check does not prove ownership or validity.
- Never collect a UPI PIN, banking password, or payment authorization inside Bill Splitter.
- A URI or QR is a request, not proof of payment. Previously shared requests cannot reliably be revoked after a bill is edited.
- Manual confirmation is sufficient for the learning version. Automated verification would need an eligible provider-supported flow, backend verification, and signed webhook handling; arbitrary personal UPI transfers may not be supported.

**Current implementation (single device):** the app runs on the payer's phone, so the Settle up card shows the payer's UPI ID field and, per friend, an amount-specific QR (scanned from the friend's own phone) and a copy-details fallback. A "Pay with UPI app" button is deliberately omitted there because it would open a UPI app on the payer's phone. The payer marks each payment received; the recorded amount is kept so a later bill change is flagged. The open-app button arrives with accounts and split requests, when each friend views their share on their own device and reports "I paid" for the payer to confirm.

## 8. Receipt Scanning Design

**Image → text extraction (OCR) → candidate structured fields → user review → validated bill.**

OCR reads text; a separate parsing step interprets item rows, amounts, and charges. Neither step guarantees correctness.

- Initial image support: JPEG, PNG, and WebP; proposed size limit: 10 MB per image. Explain unsupported formats and offer recapture.
- Camera capture requires user permission; live camera APIs require a secure context such as HTTPS or localhost. Provide file-input capture and upload fallbacks.
- Show extraction progress, retry, cancel, and manual-entry controls. Ignore stale extraction results after cancellation or image replacement.
- Highlight low-confidence fields when confidence information is available, but require review even for high-confidence output.
- Handle rotated/blurry images, duplicate tax labels, multiline item names, and confusing unit-price versus line-total columns as known risks.
- There is no crop step: the whole photo is resized to about 1600 px wide and read as is. Gemini ignores the table and background around the bill, and skipping the crop makes scanning one tap.
- **Primary reader:** the photo goes to the FastAPI backend (`POST /api/receipts/scan`), which asks Google Gemini for structured JSON (kind, label, amount) and returns amounts in paise. The API key stays on the server. The scanner tells users before upload that the photo is sent to Google. The prompt covers any Indian bill (restaurant, grocery, movie tickets, shops).
- **Fallback:** if the API is unreachable or fails, Tesseract.js reads the contrast-enhanced photo in the browser and a rule-based parser extracts lines. Without a crop it may pick up background text, so the review step matters more here. A "not a bill" answer from the AI is shown to the user instead of falling back.
- **Round-off direction:** bills often print the round-off without a sign. When the total is readable, the backend makes a single round-off line a fee or a discount, whichever makes the lines add up to the total.
- **Missing round-off:** if the model skips the round-off line, the total is a whole rupee and the lines are off by less than ₹1, the backend adds a "Round off" line for the difference.

## 9. Screens and Navigation

| Screen                 | Main content                                                                                                                                            |
| ---------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Registration / Profile | Account registration in the shared version, display name, receiving UPI ID, and owner-controlled profile updates; local profile setup in the prototype. |
| Home / History         | Create bill, recent local bills, delete history.                                                                                                        |
| Bill Setup             | Bill title, friend list, original payer, manual/scan choice.                                                                                            |
| Manual Entry           | Final-total mode or itemized mode, amounts and adjustments.                                                                                             |
| Receipt Capture        | Camera/upload, image preview, extraction progress.                                                                                                      |
| Receipt Review         | Editable extracted items, charges, totals, mismatch warnings.                                                                                           |
| Item Assignment        | Friend selections and shared-item weights.                                                                                                              |
| Split Summary          | Per-friend breakdown, reconciliation, share/export action.                                                                                              |
| Settlement             | Saved recipient details, individual amount, Pay with UPI, Show payment QR, QR download/share, and manual status.                                        |

Use mobile-first layouts, visible field labels, keyboard-operable controls, clear focus states, and text explanations rather than color-only warnings.

## 10. Key Data Entities

| Entity            | Important information                                                                                                                          |
| ----------------- | ---------------------------------------------------------------------------------------------------------------------------------------------- |
| Bill              | ID, revision, title, currency, input mode, payer ID, lifecycle status, receipt total, timestamps.                                              |
| User Profile      | Stable user ID, display name, receiving UPI ID, payment-details update timestamp; authentication identity in the shared version.               |
| Participant       | Stable bill-participant ID, referenced profile ID, and display name. The original payer's profile supplies the receiving UPI ID for that bill. |
| Bill Item         | ID, name, quantity, line total in paise, optional extracted source text.                                                                       |
| Assignment        | Item ID, participant ID, positive share weight.                                                                                                |
| Adjustment        | Type, amount or percentage, calculation base, included/additive flag, allocation rule.                                                         |
| Receipt Draft     | Extraction status, candidate fields, review state, temporary image reference.                                                                  |
| Calculated Share  | Derived allocations and final amount for a participant and bill revision.                                                                      |
| Settlement Record | Sender, receiver, recipient UPI ID used at the time, bill revision, recorded amount, manual status, timestamps.                                |

Calculated shares should be derived from the bill inputs rather than maintained as a second independently editable source of truth. Settlement records are separate historical records.

## 11. Proposed Technical Approach

This section is a recommendation for learning, not a requirement to install everything immediately.

| Area        | Proposed choice                                                     | Reason                                                                                |
| ----------- | ------------------------------------------------------------------- | ------------------------------------------------------------------------------------- |
| Frontend    | React with TypeScript and Vite                                      | React fundamentals, explicit data contracts, and a lightweight development setup.     |
| Routing     | React Router                                                        | Screen navigation and route organization.                                             |
| Styling     | CSS Modules or plain CSS initially                                  | Learn responsive design without introducing a UI-framework dependency first.          |
| State       | Local state, then `useReducer` and Context for the bill workflow    | Learn ownership, predictable updates, and shared state before adding a state library. |
| Forms       | Controlled inputs initially; consider React Hook Form and Zod later | Learn form fundamentals, then compare schema-based validation.                        |
| OCR         | Gemini via FastAPI; Tesseract.js in the browser as fallback         | Structured AI extraction with an offline path when the API is unavailable.            |
| Payment QR  | A maintained QR-code library                                        | Encode the UPI request without implementing QR encoding manually.                     |
| Persistence | Versioned local storage for bill JSON                               | Simple initial history; do not persist receipt images by default.                     |
| Tests       | Vitest, React Testing Library, and later Playwright                 | Calculation tests, user interactions, and complete browser flows.                     |
| Deployment  | Static HTTPS hosting                                                | Supports a frontend-only first release and secure camera access.                      |

**Component boundaries:** Screens coordinate workflows; reusable components render inputs and summaries; a pure calculation module owns money rules; separate adapters handle OCR, local persistence, and UPI request generation.

**Initial architecture:** React UI → validated bill state → pure split calculator → summary and settlement UI. OCR produces editable draft input; it never bypasses validation. Payments occur outside the application in the UPI app.

A backend phase adds authenticated registration, shared friend profiles with owner-controlled UPI details, access control, and durable storage. Shared bill links can accompany that phase. A verified payment-provider integration remains optional and subject to eligibility.

**Current implementation (accounts):** the FastAPI backend stores users in PostgreSQL (SQLAlchemy + Alembic). Sign-up and login use email + password (Argon2 hashes); the session is a short-lived JWT access cookie plus a rotating refresh cookie, both httpOnly and SameSite=Lax, with the frontend and API served from one origin. Accounts are optional: guests can still split and settle on one device. A signed-in user saves their name and UPI ID once and can fill it into Settle up with one tap. Recent splits are kept in the browser for guests and in the account once signed in (signing in moves the browser's splits into the account), so they follow the user across devices; each can be deleted, with Undo. Groups, invites, and split requests build on these accounts next.

## 12. React Learning and Interview Roadmap

| Stage | Build                                | React / interview concepts                                                                          |
| ----- | ------------------------------------ | --------------------------------------------------------------------------------------------------- |
| 1     | Static setup form and summary        | JSX, components, props, composition, semantic HTML.                                                 |
| 2     | Add/remove friends and enter amounts | `useState`, controlled inputs, event handling, stable list keys, immutable updates.                 |
| 3     | Equal and custom splitting           | Derived state, lifting state up, pure functions, validation, unit tests.                            |
| 4     | Item assignment and charges          | `useReducer`, state modeling, Context, separating domain logic from rendering.                      |
| 5     | Navigation and local history         | Routing, custom hooks, `useEffect` for external synchronization, effect cleanup, storage failures.  |
| 6     | Receipt capture and extraction       | `useRef`, asynchronous state, worker boundaries, cancellation, stale closures, race conditions.     |
| 7     | UPI handoff and settlement           | Browser APIs, defensive validation, frontend/backend trust boundaries.                              |
| 8     | Polish and test                      | Accessibility, error boundaries, lazy loading, profiling, justified memoization, integration tests. |

Useful interview discussion points:

- Why computed totals should not be duplicated in state or synchronized through effects.
- Why stable IDs are better list keys than array indexes when friends can be removed.
- When local state is enough and when a reducer or Context improves the workflow.
- Why money calculations use paise and how rounding conserves the total.
- How async OCR avoids blocking the UI and overwriting a newer user action.
- Why opening a payment app cannot prove a successful transfer.
- Why `useMemo` and `useCallback` should follow a measured need rather than appear everywhere.
- How pure calculation tests differ from component and end-to-end tests.

## 13. Delivery Phases

| Phase                              | Deliverable                                                                                                           | Completion condition                                                                                        |
| ---------------------------------- | --------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------- |
| 1 — Manual MVP                     | Friends, original payer, equal/custom total split, summary.                                                           | Valid splits reconcile exactly and invalid inputs are blocked.                                              |
| 2 — Item splitting                 | Item assignments, shared weights, discounts, taxes, charges.                                                          | Worked examples and rounding edge cases pass.                                                               |
| 3 — Settlement and history         | Local friend profiles with UPI IDs, UPI links, amount-specific QR download/share, local persistence, manual statuses. | QR and link agree on recipient and amount; supported-device handoff works; no false payment-success claims. |
| 4 — Receipt scanning               | Capture/upload, OCR, editable review, mismatch detection.                                                             | Receipt workflow completes and failures fall back to manual entry.                                          |
| 5 — Portfolio polish               | Accessibility, responsive UI, tests, deployment, explanation of tradeoffs.                                            | Complete workflows are demonstrated and documented.                                                         |
| 6 — Registered friends             | Authenticated accounts, shared friend profiles with UPI IDs, access control, cross-device storage.                    | Friends register independently and only owners can update their profile payment details.                    |
| Later — Optional verified payments | Eligible provider-backed payment verification.                                                                        | Provider feasibility and separate requirements are agreed first.                                            |

Both input paths belong to the target project. Manual splitting comes first so React fundamentals and calculation correctness are learned before OCR complexity.

## 14. Privacy, Reliability, and Success Criteria

### Privacy and reliability

- Treat receipt images, friend names, and UPI IDs as personal data; never send them to analytics or logs by default.
- Payment QR images expose the recipient UPI ID, requested amount, and included reference to anyone who receives them. Share deliberately and keep sensitive item details out of payment notes. Shared profiles must not become a public UPI-ID directory.
- Process images locally initially and release temporary image references after use. Store bill data locally only with an explicit save action.
- Explain that local history is readable by someone with access to that browser profile; it is neither encrypted cloud storage nor a backup.
- Handle denied camera permission, failed OCR, unsupported UPI handoff, storage limits, and damaged saved records with recoverable messages.
- If any future service requires a secret API key, keep it on a backend, never in the frontend bundle.
- Scanning may require an initial OCR model download. Do not claim full offline support without deliberately implementing and testing caching.

### Verifiable success criteria

1. A user can create a four-person equal split and reach its summary in under two minutes in a usability walkthrough.
2. All supported calculations conserve the final total exactly to the paise, including unequal ratios and rounding cases.
3. No finalized itemized bill has unassigned items, invalid allocations, or an unresolved total discrepancy.
4. Each supported receipt test case can be completed through corrected extraction or manual fallback; extraction accuracy is measured separately and not assumed.
5. A documented device/browser/UPI-app compatibility matrix records handoff and QR results. Unsupported environments retain copy-details fallback.
6. No app-open, app-return, screenshot, or user claim automatically becomes a verified payment.
7. Core entry, review, and summary flows work at 360px width and are operable with a keyboard.
8. Saved bills survive a same-browser reload, and deleted bills disappear from local history.

### Important test cases

- ₹100 among three friends; one participant; duplicate display names; decimal amounts; negative and malformed amounts.
- Shared items with 2:1 weights; removing an assigned friend; an unassigned item; all discounts consuming the subtotal.
- Multiple taxes with different bases; inclusive taxes; subtotal mismatch; zero subtotal with a positive charge.
- Camera denial; oversized/unsupported images; extraction cancellation; blurry text; late OCR completion after navigation.
- Missing or malformed UPI ID; unsupported app handoff; re-opening a payment request; changed bill after a recorded payment.
- QR/link recipient and amount equality; QR download/share; same-device fallback; profile UPI ID changes after sharing a QR; attempts to edit another user's profile.
- Storage unavailable or full; invalid saved data; history deletion; no automatic image persistence.

## 15. Recommended Starting Point

Start with **Phase 1: manual equal and custom splitting**. Keep the calculation logic independent of React and build the UI around it. Add item-based allocation next, then settlement, and finally receipt extraction.

This sequence produces a usable application early and a clear interview story: a practical problem, explicit assumptions, predictable state management, reliable money calculations, asynchronous document processing, and honest payment-integration boundaries.
