import { expect, test } from "vitest";
import { readDate, results } from "@/product/log";
import { open } from "@/product/store";
import { scoped } from "@/server/scoped";
import { signUp } from "./helpers";
import { ago, cylinders, job, mixOf, oldLog, pour } from "./lab";

const read = async (text: string) => (await signUp()).ok("POST", "/api/log", { text });
test("dates and results in the ways that labs write them", () => {
  for (const s of ["1/8/2027", "01/08/27", "2027-01-08", "Jan 8, 2027", "8-Jan-27", "Fri, Jan 8, 2027", "1/8/2027 14:05", "1/8"]) expect([s, readDate(s, "2027-02-01")]).toEqual([s, "2027-01-08"]); expect(readDate("12/30", "2027-02-01")).toBe("2026-12-30"); for (const s of ["2/30/2027", "13/1/2027", "soon", ""]) expect(readDate(s, "2027-02-01")).toBeNull();
  expect(results("4,120")).toEqual([4120]); expect(results("4120 / 4180/4,150 psi")).toEqual([4120, 4180, 4150]); expect(results("4,120, 4,180")).toEqual([4120, 4180]); expect(results("4.1 ksi")).toEqual([4100]); expect(results("-")).toEqual([]); expect(results("n/a")).toEqual([]); expect(results("broken")).toBeNull(); expect(results("4120*")).toEqual([4120]);
});
test("one row for each cylinder, with loads", async () => {
  const p = await signUp(), text = `Lab No.,Project Name,Mix ID,f'c,Date Cast,Cylinder Size,Age (days),Load (lbs),Break Date\nA1,Pier,M1,4000,${ago(40)},4x8,7,"40,000",${ago(33)}\nA1,Pier,M1,4000,${ago(40)},4x8,28,"56,000",${ago(12)}\nA1,Pier,M1,4000,${ago(40)},4x8,28,"57,000",${ago(12)}`, got = await p.ok("POST", "/api/log", { text, save: true });
  expect(got.problems).toEqual([]); expect(got.rows).toHaveLength(1); expect(got.rows[0].breaks.map((b: { age: number; psi: number }) => [b.age, b.psi])).toEqual([[7, 3180], [28, 4460], [28, 4540]]); const f = open(scoped(p.ws)); expect(cylinders(f.pours[0].id)).toHaveLength(3);
});
test("a list is only read until it is saved; pasted again it adds nothing; new results join their set", async () => {
  const p = await signUp(), text = oldLog(3), head = text.split("\n")[0]; expect((await p.ok("POST", "/api/log", { text })).rows).toHaveLength(3); expect(scoped(p.ws).count("pour")).toBe(0); await p.ok("POST", "/api/log", { text, save: true }); const again = await p.ok("POST", "/api/log", { text, save: true }); expect([again.made, again.more]).toEqual([0, 0]); expect(again.rows.every((r: { known: string }) => r.known === "same")).toBe(true); expect(scoped(p.ws).count("cylinder")).toBe(12);
  const cast = ago(20), row = (d: string) => `${head}\nN1\tOld Mill\t4000-A\t4000\t${cast}\tRoof\t3300\t${d}`; await p.ok("POST", "/api/log", { text: row(""), save: true }); const id = open(scoped(p.ws)).pours.find(x => x.label === "N1")!.id; expect(cylinders(id).map(c => [c.age, c.psi])).toEqual([[7, 3300], [28, null], [28, null], [28, null]]); expect((await p.ok("GET", `/api/pours/${id}`)).forecast.psi).toBeGreaterThan(3300);
  // a break typed by hand and the same one in the log are one break
  const hand = await pour(p, await job(p, "Hand"), await mixOf(p, "H"), "9", ago(30)), c = cylinders(hand).filter(c => c.age); for (const x of c) await p.ok("PATCH", `/api/cylinders/${x.id}`, { psi: 4400, broken_on: ago(30 - x.age) }); const same = await p.ok("POST", "/api/log", { text: `Set,Project,Mix,Specified psi,Cast,7-day,28-day\n9,Hand,H,4000,${ago(30)},4400,4400 / 4400 / 4400`, save: true }); expect(same.rows[0].known).toBe("same");
});
test("rows that can't be used are named, and the rest still come in", async () => {
  const got = await read(["Set,Project,Mix,Specified psi,Cast,7-day,28-day", `1,P,M,4000,${ago(50)},3000,4400`, `,P,M,4000,${ago(50)},3000,4400`, "3,P,M,4000,someday,3000,4400", `4,P,M,5000,${ago(50)},3000,4400`, `5,P,M,4000,${ago(50)},abc,4400`, `6,P,M,4000,${ago(5)},3000,4400`, `7,P,,4000,${ago(50)},3000,`, `Average,,,,,3000,4400`, `1,P,M,4000,${ago(50)},3000,4400`].join("\n"));
  expect(got.rows.map((r: { label: string }) => r.label)).toEqual(["1", "5", "6"]); for (const w of ["Row 3: no set number", "Row 4: \"someday\" is not a date", "Row 5: mix M is", "Row 6: \"abc\"", "Row 7: the 7-day", "Row 8: no mix", "Row 10: set 1 is in the list twice"]) expect(got.problems.join("\n")).toContain(w);
  expect((await read("Name,Thing\n1,2")).problems[0]).toContain("The first row must name the columns"); expect((await read("")).problems[0]).toContain("Paste the headings");
});
test("the log goes out as a spreadsheet and comes back whole, and no cell runs as a formula", async () => {
  const p = await signUp(); await p.ok("POST", "/api/log", { text: oldLog(4), save: true }); await pour(p, await job(p, "=cmd()"), await mixOf(p, "Z"), "Z1"); const csv = await (await p.get("/api/log")).text(); expect(csv).toContain("'=cmd()"); const q = await signUp(), got = await q.ok("POST", "/api/log", { text: csv, save: true }); expect(got.problems).toEqual([]); expect(got.made).toBe(5); const psi = (ws: string) => scoped(ws).list<{ psi: number | null }>("cylinder", { limit: 100 }).flatMap(c => c.psi ?? []).sort(); expect(psi(q.ws)).toEqual(psi(p.ws));
});
