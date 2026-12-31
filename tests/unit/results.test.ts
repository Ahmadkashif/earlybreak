import { readFileSync } from "node:fs";
import { expect, test } from "vitest";
import { EARLY, LABS, MIXES } from "@/ui/results";
const file = (n: string) => readFileSync(`docs/results/${n}.txt`, "utf8"), num = (s: string, r: RegExp) => Number(r.exec(s)![1]);
test("the figures for real mixes on the website are the ones in the saved results", () => {
  const [, three, seven] = file("uci-held").split("held: "), names = { ours: "Earlybreak ", alone: "Earlybreak, no other mixes", thumb: "rule of thumb", ratio: "average ratio", line: "straight line" };
  for (const [part, said] of [[three, EARLY], [seven, MIXES]] as const) { expect(said.n).toBe(num(part, /(\d+) mixes never seen/)); expect(said.held).toBe(num(part, /held the result in (\d+)%/)); for (const [k, n] of Object.entries(names)) expect(said[k as keyof typeof names], k).toBe(num(part, new RegExp(`${n}.*?mean error\\s+([\\d.]+)%`))); }
});
test("so are the figures for made-up labs", () => {
  const parts = file("labs-held").split("World: ").slice(1), names: Record<string, string> = { Earlybreak: "Earlybreak ", "7-day break divided by 0.7": "7 days is 70%", "The mix's own average ratio": "the mix's average ratio", "The mix's own average gain in psi": "the mix's average gain in psi", "The mix's average, no early break": "the mix's average, early break ignored" };
  for (const [i, w] of LABS.entries()) { const t = parts[i]; expect(w.low).toBe(num(t, /(\d+) came out under/)); expect(w.flags).toBe(num(t, /: (\d+) flags/)); expect(w.held).toBe(num(t, /held the result in (\d+)%/));
    for (const [n, error, caught] of w.rows) { expect(error, n).toBe(num(t, new RegExp(`  ${names[n]}.*10 or more\\s+([\\d.]+)%`))); expect(caught, n).toBe(n === "Earlybreak" ? num(t, /, (\d+) of \d+ low pours caught/) : num(t, new RegExp(`by "${names[n]}": (\\d+)`))); } }
});
