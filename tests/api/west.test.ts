import { afterEach, expect, test, vi } from "vitest";
import { type Person, signUp } from "./helpers";
import { cylinders, job, mixOf, pour } from "./lab";

afterEach(() => { vi.useRealTimers(); });
// It is already January 15 in New York, and still January 14 in Los Angeles. A workspace that moves there keeps the days it saved.
const SAVED = "2027-01-15", TODAY = "2027-01-14";
const at = (now: string) => vi.useFakeTimers({ toFake: ["Date"], now: new Date(now) });
const answer = async (r: Response) => [r.status, r.ok ? "" : (await r.json()).error];
const FINE = [200, ""];
const move = (p: Person, timezone: string) => p.ok("PATCH", "/api/lab", { timezone });
async function start(cast: string) {
  at("2027-01-15T06:00:00Z");
  const p = await signUp(); await move(p, "America/New_York");
  const id = await pour(p, await job(p), await mixOf(p), "A", cast), [c] = cylinders(id);
  return { p, id, read: () => cylinders(id)[0], set: async (x: object) => answer(await p.call("PATCH", `/api/pours/${id}`, x)), breaks: async (x: object) => answer(await p.call("PATCH", `/api/cylinders/${c!.id}`, x)) };
}

test("after a move west, a set that was cast today can still be changed", async () => {
  const { p, set, breaks } = await start(SAVED); await move(p, "America/Los_Angeles");
  expect(await set({ place: "Bay 2", cast_on: SAVED })).toEqual(FINE);
  const AHEAD = [400, "The cast date is in the future."];
  expect(await set({ cast_on: "2027-01-16" })).toEqual(AHEAD);
  // No break counts as younger than a day: today is before the day after casting.
  expect(await breaks({ psi: 2200, broken_on: TODAY })).toEqual([400, "A cylinder can't be broken before the day after it was cast."]);
  expect([await set({ cast_on: TODAY }), await set({ cast_on: SAVED })]).toEqual([FINE, AHEAD]);
});

test("after a move west, a break that is saved already can still be changed", async () => {
  const { p, set, breaks, read } = await start("2027-01-13"); expect(await breaks({ pounds: 30000, broken_on: SAVED })).toEqual(FINE);
  const was = read()!.psi!; await move(p, "America/Los_Angeles");
  // Another load, as the form sends it, and then only the width of the cylinder.
  expect(await breaks({ pounds: 33000, broken_on: SAVED, fracture: "", note: "Read again" })).toEqual(FINE); expect(read()!.psi).toBeGreaterThan(was);
  const wide = read()!.psi!; expect(await breaks({ inches: 4.1, broken_on: SAVED })).toEqual(FINE);
  expect(read()).toMatchObject({ broken_on: SAVED }); expect(read()!.psi).not.toBe(wide);
  // A new day is still checked, in both ways of saving, and so is a day before the casting.
  expect([await breaks({ pounds: 33000, broken_on: "2027-01-16" }), await breaks({ broken_on: "2027-01-16" }), await breaks({ broken_on: "2027-01-13" })]).toEqual([[400, "That day has not come yet."], [400, "Check the date of the break."], [400, "Check the date of the break."]]);
  expect(await set({ cast_on: SAVED })).toEqual([400, "The cast date is in the future."]);
  expect([await breaks({ broken_on: TODAY }), await breaks({ broken_on: SAVED })]).toEqual([FINE, [400, "Check the date of the break."]]);
});
