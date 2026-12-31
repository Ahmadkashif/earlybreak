# Earlybreak

Earlybreak reads a lab's 7-day cylinder breaks and tells you which pour will probably end short on day 28. It is a web app for US construction materials testing labs.

1. Paste your break log. Old pours teach Earlybreak how each mix gains strength.
2. Type loads at the press, on a phone. Each one gives the strength in psi and the forecast at once.
3. See which pours need a look, with a range, the chance of ending short, and what breaking a spare would add.
4. Write down what you decide. Send the engineer a one-page notice as a link or a PDF. They answer without an account.
5. On day 28 the result is set beside the forecast and the 70 percent rule. The score is on its own page.

The 28-day break decides. Earlybreak never replaces a test, accepts concrete or says that a structure is safe to load. A named person makes each decision.

## Run it
With Docker: `docker compose up --build`, then open http://127.0.0.1:5241.

Without Docker, on Node 24:

```sh
npm ci
npm run build
npm start          # http://127.0.0.1:5241
```

Press "Open the sample lab" for a made-up lab with pours in every state. `npm run seed` makes a sample account and prints how to sign in. Settings are in `.env.example`, and none is needed on your own computer.

- **Usage data:** none is sent. The scripts switch off the web framework's own reporting.
- **Health check:** `GET /api/health`.
- **Database:** one SQLite file in `DATA_DIR`. Migrations run at start, or with `npm run migrate`.
- **Email:** without `SMTP_URL`, messages wait in the outbox. Read them with `npm run outbox`.
- **Payment:** without the Stripe settings no money can be taken, and free trials don't end.

### Backup and restore
`npm run backup` writes a copy of the database while the app runs. To restore, stop the app, put the copy's contents in an empty `DATA_DIR`, and start it again. Keep copies on another machine, and try a restore before you need one.

## Tests
```sh
npm test                                # engine and API
npx playwright install chromium         # once
npm run test:e2e                        # full journey, laptop and phone, with axe
```
`PW_CHANNEL=chrome npm run test:e2e` uses an installed Chrome instead.

## How well it works
**No testing lab has tried it on its own breaks yet.** We tested it in two ways. Both test parts were set aside before the method was designed and scored once.

### Real mixes from published research
[Concrete Compressive Strength](https://doi.org/10.24432/C5PK67) (I-Cheng Yeh, UCI, CC BY 4.0) has mixes with breaks at several ages. These are lab mixes with one result for each age, so this tests a mix that the lab has never used before. The table shows the average distance from the real 28-day strength.

| | From the 3-day break, 60 mixes | From the 7-day break, 55 mixes |
|---|---|---|
| Average ratio of the other mixes | 35.0% | 19.3% |
| Rule of thumb: 7 days is 70%, 3 days 45% | 20.7% | 17.5% |
| Straight line through the other mixes | 16.5% | 11.4% |
| **Earlybreak** | **11.4%** | **8.0%** |
| 80% range held the result in | 80% | 85% |

### Made-up labs
We found no open log with the 7-day and 28-day breaks of the same building-site pours. So we made 200 labs with 150 pours each. How much the pours differ comes from [958 cylinders from sites in Florida](https://www.mdpi.com/2673-4109/3/1/4) (R. Antunes, CC BY 4.0). Nobody knows which rule real mixes follow between day 7 and day 28, so we tried three. The table is for mixes with ten or more finished pours.

| Average error | Gain is a share | Gain is a fixed number of psi | Gain follows the square root |
|---|---|---|---|
| 7-day break divided by 0.7 | 14.8% | 15.7% | 14.6% |
| The mix's own average ratio | 10.0% | 12.2% | 7.9% |
| The mix's average, early break ignored | 8.6% | 8.8% | 9.0% |
| The mix's own average gain in psi | 7.6% | 7.3% | 5.8% |
| **Earlybreak** | **6.5%** | **5.7%** | **5.4%** |
| 80% range held the result in | 83% | 90% | 88% |

| Low pours found, with the same number of flags | of 634 | of 621 | of 636 |
|---|---|---|---|
| 7-day break divided by 0.7 | 239 | 310 | 275 |
| The mix's own average gain in psi | 294 | 356 | 379 |
| **Earlybreak** | **315** | **392** | **382** |

What this says:
- **It misses many low pours.** At a 30% chance or more, it found 50% to 63% of them. The rest looked normal on day 7. A pour without a flag can still end short.
- **The 70 percent rule is a poor guide.** Earlybreak's error is less than half of it.
- **Adding the mix's own average gain in psi is a good simple way.** Once a mix has ten finished pours it comes close, and in the third case it is nearly as good.
- **The highest chances are too high.** Where it said 84% to 86%, 67% to 80% ended short.

`node bench/labs.ts held` runs the second test. For the first, download the data, split it with `bench/split.py`, then run `node bench/uci.ts <folder> held`. The raw output is in `docs/results/`.

## The rule for low tests
ACI 318-19 section 26.12.3.1, from the [American Concrete Institute's own answer](https://www.concrete.org/frequentlyaskedquestions.aspx?faqid=13): every average of three tests in a row must reach the specified strength, and no test may be more than 500 psi under it, or 10% where more than 5,000 psi is specified. `rules/acceptance.json` has the limits, the link and the date we read it. Your project's own specification comes first.

## What it doesn't do
US units and the US rule only. No cubes, cores, beams, grout, mortar or shotcrete. No sensors or maturity, no forecast for early loading, no cable from the press, no signed lab reports and no invoices.

## How it is built
- `src/engine/`: plain TypeScript with no web code. `forecast` learns the mixes and works out range and chance, `accept` applies the rule for low tests.
- `src/product/`: sets, mixes, the pasted log, notices, score, PDFs.
- `src/server/`: accounts, workspaces, billing and mail.
- `src/app/`, `src/client/`, `src/ui/`: website and app screens.

Data and licences are in `DATA_LICENSES.md`.

## Licence

Copyright (c) 2026 Ahmad Kashif. AGPL-3.0, see `LICENSE`: if you host a changed version for others, you must share your changes. Fonts, data and packages by others keep their own licences, listed in `DATA_LICENSES.md`.
