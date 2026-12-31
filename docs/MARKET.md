# Market for Earlybreak

Seen on 2026-12-31. "Our estimate" means nobody measured it. "Second-hand" means we read it in a list or a search result and not on the seller's own page. Check those before you quote them.

## Who buys
The manager of one branch of a US construction materials testing lab. The branch molds concrete cylinders on building sites and breaks them at 7 and 28 days.

US testing laboratories with staff, NAICS 541380, from [County Business Patterns 2023, US Census Bureau](https://www.census.gov/programs-surveys/cbp.html):

| Staff | Establishments |
|---|---|
| Under 5 | 3,184 |
| 5 to 9 | 1,407 |
| 10 to 19 | 1,274 |
| 20 to 49 | 956 |
| 50 to 249 | 571 |
| 250 and over | 71 |
| **All** | **7,463** |

The code has every kind of testing lab: food, water, electronics, metal. We found no public count of those that break concrete. If a quarter of the 2,801 places with 10 to 249 staff do, that is about 700 branches (our estimate). At 5% of them and $190 a month on average, that is 35 branches and about $80,000 a year. **This is a small market.** It grows only if ready-mix plants, contractors with their own labs or other countries buy too.

## What they do now
Someone looks at the 7-day break, sometimes divides it by 0.7, and waits. The full record is in a lab system or a spreadsheet.

## Rivals

| Product | Price a month | What it does | Source |
|---|---|---|---|
| Simplecrete | $269 for a lab branch, $169 for a ready-mix plant, a month's trial | The lab's paperwork: samples, breaks, reports | [simplecrete.com/pricing](https://simplecrete.com/pricing) |
| ForneyVault | $120 | Results straight from the press to the lab's record | [SourceForge](https://sourceforge.net/software/construction-materials-testing-cmt/), second-hand |
| Omnant | $20 to $55, unit unclear | Field and lab reports | [omnant.com](https://omnant.com/) |
| Spectra QEST | no public price | The system of many larger firms | second-hand |
| Command Alkon COMMANDqc | no public price | Quality control and strength forecasts for concrete producers | second-hand |
| Giatec SmartMix | no public price | Mix forecasts for concrete producers | second-hand |
| Giatec SmartRock | $135 to $275 for a sensor (one-off) | Strength in place from temperature | second-hand |
| Breakbench | not on sale yet | Break records for labs | search result |

**Where we are better, for one group.** Labs that are not producers, and that want a warning and not a new system:
1. A forecast for each pour from the lab's own breaks, with a range and a chance. We found this only in tools for producers.
2. It says which spare to break and what that would add.
3. The notice to the engineer is one page and is answered by link.
4. It keeps an open score against the 70 percent rule.
5. It sits beside any lab system. The way in is a pasted sheet.

**Where they are better.** Signed reports, dispatch, invoices, a cable from the press, other tests, support and years of use. A lab without any system should buy one of those first. SmartRock measures the concrete in the structure, which no cylinder forecast does. Any of these companies could add a forecast, and those with thousands of records would do it well.

## Price
![Our estimate of revenue at five prices](demand.svg)

| Price a month | Of 100 branches that paste a log, how many stay | Revenue a month | Why |
|---|---|---|---|
| $49 | 30 | $1,470 | Under a fifth of the price of Simplecrete, and support costs us the same |
| $99 | 26 | $2,574 | Less than any lab system for a branch whose price we could open. A manager can put it on a card |
| **$199** | 17 | $3,383 | Under the $269 of a full lab system, because it does one thing beside it |
| $299 | 10 | $2,990 | More than Simplecrete, which does all the paperwork |
| $499 | 4 | $1,996 | Needs head office, a trial with several branches and a cable to the press |

All of these shares are our estimate. Nothing here was measured with buyers.

**Chosen:** Bench at $99 for 60 pours in 30 days, Branch at $199 for 300, Busy branch at $399 for 1,500. A small branch gets a price it can pay without head office. 30 days free, because a pour cast on the first day is decided on day 28.

## Cost to serve one branch (our estimate)
| | a month |
|---|---|
| Computing and storage | $0.20 |
| Email | $0.10 |
| Card fees on $199, at about 3% plus $0.30 (check Stripe's current price) | $6.27 |
| Support, 30 minutes at $40 an hour | $20.00 |
| **Together** | **about $27** |

A forecast takes a few thousandths of a second. The limit on supply is support and trust, not computing.

## The first 100 customers
**Where they gather:** state chapters of the American Concrete Institute, which certify the field technicians; the American Council of Independent Laboratories; state councils of engineering companies; the public lists of accredited labs; and the trade show World of Concrete each January. Read each group's rules on selling first.

**First 10:** independent labs with one to five branches near you. Ask for last year's break log without project names. Hide the 28-day results, forecast them, and show the branch our error beside the 70 percent rule on its own concrete. That is also the first real test of the method.

**Message to a lab manager, for the owner to send:**

> Hi, I made a small program that reads a lab's 7-day cylinder breaks and warns which pours will probably end short on day 28.
>
> Could you give me last year's break log for two or three mixes? Project names can be left out. I'll forecast each 28-day result from the 7-day break alone and send you the errors, next to dividing by 0.7. If your own rule is closer, I'll tell you that.

**Post for a group, for the owner to send:**

> When a 7-day break looks weak, what do you do that day? I made a tool that learns how each mix gains strength from the lab's own breaks and gives a range for day 28. There is a sample lab you can open without an account. I'd like to hear where the forecast looks wrong to you.

**Then:** 10 branches from visits, 30 from chapters and associations, 40 from more branches of the same firms, 20 from ready-mix plants that ask for it. These numbers are a plan, not a forecast.

## What the owner must supply
- A domain, hosting with a disk and backups, and an email sender.
- A Stripe account, its keys and three prices.
- A lawyer's look at the privacy page, the terms and the wording of the notice. They are drafts.
- A trademark search for "Earlybreak".
- Real break logs from three or more labs. The only real concrete in our test is lab mixes from published research.
- A licensed engineer who reads the notice and the rule for low tests.
- By hand: Tennessee's report RES2024-06 on early strength. The state's site refuses programs, so we didn't fetch it.
