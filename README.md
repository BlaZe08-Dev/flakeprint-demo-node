# flakeprint-demo-node

A small orders/checkout API in Node.js + TypeScript, tested with Vitest, used to demo
[Flakeprint](https://github.com/raunaksahahere/flakeprint). Most tests are solid. Five are
**flaky on purpose**, each for one common real-world reason, and one is **broken** (fails every
run) so you can show how Flakeprint tells "flaky" apart from "broken".

Each one is marked in the code with `// FLAKY (demo): <cause>` or `// BROKEN (demo): ...`.

## The app

Plain `node:http`, no runtime dependencies.

| File | What it does |
|---|---|
| `src/app.ts` | Routes: `GET /health`, `GET /products`, `POST /orders`, `GET /orders/:id`, `POST /orders/:id/pay` |
| `src/server.ts` | `listen(handler, port)` / `close(server)` |
| `src/orders.ts` | Creates orders: prices them, reserves stock, runs a risk check, holds stock for 15 minutes |
| `src/cart.ts` | Subtotal, 10% bulk discount from 10 units, free shipping from $50, 8% tax |
| `src/inventory.ts` | In-memory stock levels (module-level state) |
| `src/payments.ts` | Async card capture against a local fake gateway (answers in 20–60 ms) |
| `src/risk.ts` | Local fake fraud-scoring service (~300 ms) |
| `src/webhooks.ts` | Posts order events to a merchant webhook |
| `src/money.ts`, `src/catalog.ts` | Cents formatting, product catalog |

Nothing calls the internet: the "gateway", "risk service" and "merchant webhook" are local fakes.

## The flaky tests

Vitest runs with `sequence.shuffle: true` (random file and test order, seed printed each run) and
`maxWorkers: 2`, as a team would to surface order bugs. Failure rates are from 50 local runs.

| Test | File | Cause | Fails | The right fix |
|---|---|---|---|---|
| `payments > marks the payment captured shortly after it starts` | `test/payments.test.ts` | **Fixed sleep racing async work**: waits a fixed 50 ms for a gateway that answers in 20–60 ms. | ~15–25% | Wait for the work, not the clock: `await done` (the promise `start()` returns), or `await vi.waitFor(() => expect(...).toBe('captured'))`. |
| `places an order end to end over HTTP` | `test/checkout.test.ts` | **Hard-coded port shared by parallel files**: listens on 4010, and so does `test/webhooks.test.ts`. When both files run at once, the second `listen()` gets `EADDRINUSE`. | ~20% | `listen(createApp(), 0)` and use the returned `url` (the OS picks a free port), as `test/api.test.ts` already does. |
| `delivers order.created to the merchant webhook` | `test/webhooks.test.ts` | Same port 4010 collision; whichever file binds second loses, so this one fails in some runs too. | ~0–30% (depends on which file wins) | Same: listen on port 0. |
| `priceCart > charges shipping on a small order` | `test/cart.test.ts` | **Unseeded random test data**: qty 1–4 at $8–$20 is usually under $50, but sometimes reaches the free-shipping threshold. | ~15–25% | Use fixed values that are clearly small (e.g. 2 × $12.00), or a seeded generator constrained to subtotals under $50; add a separate test at the threshold. |
| `orders > holds stock for 15 minutes` | `test/orders.test.ts` | **Date/time dependence**: the test reads the clock, the order reads it again ~300 ms later and both cut to whole seconds; when the second ticks over in between, they differ by 1 s. | ~15–30% | Control time: `vi.useFakeTimers(); vi.setSystemTime(...)` (and advance timers), or inject a clock into `Orders`; or assert a range (`before ≤ expiresAt ≤ after`). |
| `desk lamp (2 in stock) > shows the lamp as in stock` | `test/inventory.test.ts` | **Shared mutable module state + test order**: two other tests in the block reserve the 2 lamps from a module-level `Map`. In the 1-in-3 orders where both run first, the lamp is sold out. | ~33% | Reset state per test: export a `resetStock()` and call it in `beforeEach`, or make the inventory an instance created per test instead of module state. |
| `money > formats refunds with the minus sign first` | `test/money.test.ts` | **Broken, not flaky**: `formatMoney(-500)` returns `$-5.00`. | 100% | Fix `formatMoney`: `(cents < 0 ? '-' : '') + '$' + (Math.abs(cents) / 100).toFixed(2)`. |

The fixes are deliberately **not** applied; that is what Flakeprint's *Propose fix* is for.

## Run it locally

Node 22.18+ (CI uses Node 24).

```bash
npm ci
npm test                 # one run; writes reports/junit.xml (every <testcase> has file="test/...")
npm start                # the API on http://127.0.0.1:3000 (PORT=... to change)
npm run typecheck

# run the suite 10 times and watch the flaky tests flip
for i in $(seq 10); do npx vitest run --reporter=dot 2>&1 | grep -E "FAIL|Tests "; done

# re-run with a given order (the seed is printed at the top of each run)
npx vitest run --sequence.seed=1234
```

With the Flakeprint CLI (`flakeprint.mjs` from a [release](https://github.com/raunaksahahere/flakeprint/releases), Node 22+):

```bash
gh release download -R raunaksahahere/flakeprint -p flakeprint.mjs
node flakeprint.mjs stress --runtime local --runs 10 --results 'reports/junit*.xml' -- npm test --silent
```

It runs the suite 10 times as attempts on the same commit and should list the five tests above
as **confirmed flaky** and the refund test as **broken**.

## How Flakeprint is wired in

- `.github/workflows/tests.yml`: on push, pull request and manual dispatch, runs `npm test`, then
  `raunaksahahere/flakeprint@v0` with `results: reports/junit*.xml` and the test step's outcome.
  Each attempt is recorded on the **`flakeprint-data`** branch of this repo (no external storage).
  Permissions: `contents: write` (the data branch), `actions: read` (job links),
  `pull-requests: write` (sticky PR comment).
- `.github/workflows/stress.yml`: `workflow_dispatch` with a `runs` input, calling Flakeprint's
  reusable stress workflow: the suite N times on Linux, Windows and macOS, under `TZ=UTC` and
  `TZ=Asia/Kolkata`. Results are in each job's summary.

Flakeprint only calls a test flaky when it **failed and passed on the same commit with the same
settings**. To make that happen on GitHub:

1. Open **Actions → tests** on a failed run and click **Re-run failed jobs**; the second attempt's job
   summary lists the tests that flipped. Or click **Run workflow** again on the same commit
   (`gh workflow run tests.yml`).
2. Because `money > formats refunds...` fails every time, it is reported as **broken**, never flaky.

## What to show in the Flakeprint dashboard

- **Repo overview**: tracked / healthy / flaky / broken counts, top time-wasting tests, recent activity.
- **Flaky tests / Broken tests** lists: the five flaky tests above, and the refund test as broken.
- **Test page** (click a flaky test): flake rate with credible interval, run timeline (fail/pass on
  the same commit with links to both runs), error fingerprints (e.g. `EADDRINUSE` vs an assertion),
  commit and environment history, and the **Reviewer assistant**.
- **Explain**: "Ask for an AI explanation" on the test page: observed facts first, AI hypotheses
  shown separately.
- **Propose fix** (flaky tests only, write access): sends the facts and the test file (it reads the
  `file` attribute from the JUnit report) to the backend and opens a **draft PR** labelled
  `flakeprint-fix`, or an issue if the edit does not apply cleanly. Compare it with "The right fix" above.
- **Runs page → Run stress**: dispatches `stress.yml` with 1–10 runs; the latest stress runs and the
  fix PRs/issues are listed there too.
