# Status

Version 0.1, 2027-01-01. Each acceptance criterion in `docs/PRODUCT.md`, with its proof.

| # | What must be true | Proof |
|---|---|---|
| 1 | The sums are right | `tests/unit/engine.test.ts`: load to psi for both cylinder sizes, the average of a set, three in a row and both limits, by hand. The rule and its source are on the screen "How the lab works" |
| 2 | It beats the simple ways | `docs/results/uci-held.txt` and `labs-held.txt`: closer than every simple way we tried, on real lab mixes and on made-up labs. **On breaks from real building sites it is not tested.** In one kind of made-up lab, adding the mix's own average gain in psi was nearly as good (5.8% against 5.4%) |
| 3 | The range is honest | The same files: the 80% range held 80% and 85% of real mixes, and 83% to 90% in made-up labs. **Met only in part for the chances:** where it said 84% to 86%, 67% to 80% ended short |
| 4 | It never uses the future | `tests/api/breaks.test.ts`, "what was said uses only what was known that day" |
| 5 | On your own data | `tests/api/log.test.ts`: one row for a pour or for a cylinder, loads or psi, and unreadable rows named. The browser journey pastes a log and types a pour on a phone |
| 6 | At the press | `tests/api/breaks.test.ts`: a load, a double entry, undo, and a cylinder set aside with a reason. The browser journey |
| 7 | What to do is plain | `tests/api/breaks.test.ts`, "every decision is written with a name"; the browser journey |
| 8 | The notice works | `tests/api/breaks.test.ts` reads the words in the PDF; the browser journey answers by link; `tests/api/share.test.ts` switches it off |
| 9 | The score is honest | The Score page keeps forecasts made at the time apart from those worked out afterwards; `tests/api/breaks.test.ts` |
| 10 | Works for a stranger | `tests/e2e/journey.spec.ts` at 360 px and 1280 px, with axe on every page |
| 11 | Private | `tests/api/isolation.test.ts`, every address with an id; `tests/api/share.test.ts` for the engineer's link |
| 12 | Results are safe | `tests/api/finished.test.ts`: once a cylinder is broken, or a set has a decision or a notice, only an owner can delete it, also after an undo. An engineer's earlier answer stays in the history; the browser journey as a member |

## Test results
Run on 2027-01-01 from a clean copy with a fresh install.

| Test | Result |
|---|---|
| Engine and API, `npm test` | 111 passed in 16 files |
| Browser, `npm run test:e2e` | 12 passed: 6 on a laptop, 6 on a 360 px phone |
| Accessibility, axe WCAG 2.1 AA | nothing found on any page |
| `npm audit` | 0 known problems |
| Lighthouse, phone, home page | performance 96 and 99 in two runs, accessibility 100 |
| Lighthouse, phone, five other pages | performance 99 |
| Home page weight | 199 KB |
| A lab with 9,000 pours | list of open pours in about 0.5 seconds, all pours in 2.6, pasting 1,000 rows in 1.3 to 5.9 |

`tests/api/breaks.test.ts` goes through what a person can pick: both cylinder sizes, every design age and every decision.

## Limits

- No testing lab has used it yet, and we have no breaks from real building sites with both ages.
- It misses low pours. In the made-up labs it found 50% to 63% of them.
- A new mix has little to learn from. The figures for made-up labs are for ten or more finished pours.
- US units and the US rule only.
- A break that was undone before this version is marked from the history, which names a set by its number. When two sets had the same number, a member can still delete them if nothing else is on file.
- In the sample lab, the history page shows the time the sample was made, not the made-up dates of its decisions.
- Stripe and outgoing mail were tested with stand-ins, not with live accounts.
- The Docker file has not been built for this product.

## Before launch, for the owner

- [ ] Lawyer's review of `/privacy`, `/terms` and the wording of the notice. All are drafts.
- [ ] A licensed engineer's reading of the notice and of the rule for low tests.
- [ ] Trademark search for "Earlybreak". It is a working name.
- [ ] `AUTH_SECRET`, `APP_URL`, `CONTACT_EMAIL`, `SMTP_URL`, `MAIL_FROM`, and the Stripe keys and prices. Without the Stripe keys no money can be taken, and free trials don't end.
- [ ] One lab's break log of a year or more, to test the method on.
- [ ] A server with daily backups.
