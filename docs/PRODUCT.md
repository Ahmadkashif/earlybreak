# Earlybreak (folder: breakcast)

**Promise:** Know in the first week which pour will probably come up short on day 28.

## The buyer
The manager of one branch of a US construction materials testing lab. Their technicians mold concrete cylinders on building sites, the lab crushes a few at 7 days and the rest at 28, and the reports go to an engineer. A branch handles 50 to 500 pours a month.

## Their job today
The lab breaks a cylinder at 7 days and looks at it. Somebody may divide by 0.7 to guess day 28. That guess is wrong by about 15 percent, because every mix gains strength at its own speed, slag and fly ash most of all. So a weak pour is found on day 28, when more floors stand on it. The engineer is angry, cores are drilled, and the lab has to explain a number it had in its files for three weeks.

## Who we serve better than the rivals
Command Alkon and Giatec SmartMix forecast strength for the companies that make concrete. Simplecrete, ForneyVault and Spectra run a lab's paperwork (see `MARKET.md`). Earlybreak sits beside the lab's own system and does one thing for the lab:

1. **It learns each mix from the lab's own breaks.** A new mix starts from what the lab's other mixes and the recipe say.
2. **It gives a range and a chance, not one number.** "Probably 3,900 psi, between 3,600 and 4,230. 58 percent chance it ends under 4,000."
3. **It says what to do while there is time:** which spare cylinder to break, and by how much that would narrow the range.
4. **It writes to the engineer.** A one-page notice with the evidence. The engineer answers by link.
5. **It keeps score.** Every forecast is stored on the day it is made and set against day 28, next to the 70 percent rule.

## The line we never cross
The 28-day break decides. Earlybreak only adds tests and calls, it never replaces a test, never says a pour is acceptable early, and never says a structure is safe to load. A named person writes down each decision.

## The journey
Sign up. Paste the lab's break log from a spreadsheet: old pours teach the mixes, open pours appear on the board. Each morning open the breaks that are due and type loads at the press, on a phone. See what changed. Open a pour that may come up short, read why, break a spare, send the notice. On day 28 the result arrives and the score moves.

## Acceptance criteria
1. **The sums are right.** Load to psi for both cylinder sizes, the average of a set, the average of three tests in a row and both limits of ACI 318-19 26.12.3.1 match sums done by hand. The rule and its source are on the screen.
2. **It beats the simple ways.** On real mixes it hasn't seen (University of California Irvine data) and on made-up labs, forecasts are closer than the 70 percent rule, a fixed ratio, an average gain, and the mix's own average. Figures are in the README.
3. **The range is honest.** The 80 percent range holds about 80 percent of results in those tests, and the chances come true about as often as they say.
4. **It never uses the future.** A stored forecast only uses breaks from before that day.
5. **On your own data.** Paste or upload a break log with one row for a pour or one for a cylinder. Type a pour on a phone. Rows we can't read are named, with the reason.
6. **At the press.** The breaks due today are one list. Load or psi can be typed, undone, or a cylinder set aside with a reason.
7. **What to do is plain.** Each pour that may come up short shows the chance for each limit, and what a spare cylinder would add. A decision has a name and a time.
8. **The notice works.** PDF and link carry the same evidence. The engineer answers with a name and no account. The link can be switched off.
9. **The score is honest.** Forecasts made at the time are kept apart from those worked out afterwards.
10. **Works for a stranger.** A sample lab without an account, the full journey on a phone and a laptop, keyboard and screen reader, axe finds no fault.
11. **Private.** One lab can never read or change another's data.

## Not in version one
Metric units, cubes and other countries' rules, cores, beams, grout, mortar and shotcrete, sensors and maturity, curing for early loading, a direct cable to the press, the lab's full reports, invoices, and forecasts of anything but compressive strength.
