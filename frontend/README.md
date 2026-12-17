# Bill Splitter — Frontend

Split shared bills fairly, item by item, and settle up with UPI. See
[`docs/PROJECT_OVERVIEW.md`](../docs/PROJECT_OVERVIEW.md) for scope, calculation rules, and roadmap.

## Tech stack

React 19 · TypeScript (strict) · Vite · CSS Modules · Vitest + React Testing Library ·
ESLint + Prettier · Husky + lint-staged + commitlint · GitHub Actions CI

## Getting started

Requires Node.js 22+.

```bash
npm install
npm run dev
```

## Scripts

| Script              | Purpose                                        |
| ------------------- | ---------------------------------------------- |
| `npm run dev`       | Start the dev server                           |
| `npm run build`     | Type-check and build for production            |
| `npm run typecheck` | Run the TypeScript compiler                    |
| `npm run lint`      | Lint with ESLint (zero warnings allowed)       |
| `npm run format`    | Format with Prettier                           |
| `npm test`          | Run tests once (`npm run test:watch` to watch) |
| `npm run coverage`  | Run tests with a coverage report               |
| `npm run validate`  | Typecheck, lint, format check, and test        |

## Project structure

```
src/
  app/              App shell and providers
  domain/           Pure business logic (money, allocation, splitting), no React
  features/
    auth/           Optional accounts: sign in/up pages, account page, AuthProvider (useAuth)
    bill/           Bill state: reducer, context, and the derived split (computeSplit)
    friends/        Add/remove friends and choose the payer
    home/           Home screen and Recent splits (browser for guests, account when signed in)
    receipt-scan/   Read a bill photo (Tesseract.js OCR), parse lines, review before adding
    split/          Equal, custom, and item-based split inputs
    summary/        Per-friend breakdown and amounts owed
  shared/
    lib/            Small utilities (cx for class names, apiRequest for calling the backend)
    ui/             Reusable components (Button, Card, Field, MoneyInput)
  test/             Test setup and a fake accounts API (every test starts as a guest)
```

- **Imports:** use the `@/` alias for anything outside the current folder
  (`import { formatRupees } from '@/domain/money'`) and `./` within it.
- **Styles:** each component has a colocated `*.module.css` file. `src/index.css` holds only
  design tokens, the reset, and base element styles.
- **Tests:** live next to the code they test as `*.test.ts(x)`.

All money is stored as integer **paise** (`Paise` type) and split using the largest-remainder
method, so every allocation sums to the bill total exactly.

## Conventions

- Commits follow [Conventional Commits](https://www.conventionalcommits.org/), e.g.
  `feat: add equal split screen`. Enforced by commitlint.
- Pre-commit hooks lint and format staged files. Hooks install automatically on `npm install`
  once the repository root (`Bill splitter/`) is a git repository; run `npm run prepare` after
  `git init`.
- CI (`.github/workflows/ci.yml`) runs typecheck, lint, format check, tests, and build.
