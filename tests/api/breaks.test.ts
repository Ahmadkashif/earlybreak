import { expect, test } from "vitest";
import { db } from "@/server/db";
import { DECISIONS, open, REPLIES } from "@/product/store";
import { sayOn, score, standings, waiting } from "@/product/outlook";
import { scoped } from "@/server/scoped";
import { pdfText } from "../pdf";
import { Browser, join, lastMail, signUp } from "./helpers";
import { ago, broke, cylinders, job, link, mixOf, notice, oldLog, pour } from "./lab";

const paper = async (r: Response) => (await pdfText(new Uint8Array(await r.arrayBuffer()))).join(" ").replace(/\s+/g, " ");
const why = async (r: Response) => [r.status, (await r.json()).error];

test("from an old log to a warning: the lab's own gain is learned, and the same early break means more or less by mix", async () => {
  const p = await signUp(), got = await p.ok("POST", "/api/log", { text: `${oldLog(20)}\n${oldLog(20, { mix: "4000-B", gain: 1.18 }).split("\n").slice(1).join("\n").replaceAll("\nL", "\nK").replace(/^L/, "K")}`, save: true });
  expect(got.problems).toEqual([]); expect(got.made).toBe(40); const f = open(scoped(p.ws)), id = (code: string) => [...f.mixes.values()].find(m => m.code === code)!.id, project = [...f.projects.keys()][0];
  const say = async (code: string) => { const s = await pour(p, project, id(code), `new ${code}`); return (await broke(p, s, 7, 3200, ago(1))).forecast; }, a = await say("4000-A"), b = await say("4000-B");
  // 3,200 x 1.4 = 4,480 and 3,200 x 1.18 = 3,776
  expect(Math.abs(a.psi / 4480 - 1)).toBeLessThan(0.04); expect(Math.abs(b.psi / 3776 - 1)).toBeLessThan(0.05); expect(a.short).toBeLessThan(0.15); expect(b.short).toBeGreaterThan(0.6); expect(a.level).toBe("fine"); expect(b.level).toBe("call");
});
test("a load gives the strength, a late or double entry is refused, and undo brings the cylinder back", async () => {
  const p = await signUp(), id = await pour(p, await job(p), await mixOf(p)), c = cylinders(id)[0], send = (v: object, x = c.id) => p.call("PATCH", `/api/cylinders/${x}`, v);
  // 40,000 lb on a 4 inch cylinder: 40,000 / 12.566 = 3,183, to the nearest 10
  expect((await (await send({ pounds: 40000, broken_on: ago(1) })).json()).cylinder).toMatchObject({ psi: 3180, pounds: 40000, by_name: expect.any(String) });
  expect(await why(await send({ psi: 3000, broken_on: ago(-1) }))).toEqual([400, "That day has not come yet."]); expect(await why(await send({ psi: 3000, broken_on: ago(8) }))).toEqual([400, expect.stringContaining("before the day after")]); expect(await why(await send({ pounds: 200 }))).toEqual([400, expect.stringContaining("Check the load")]); expect((await send({})).status).toBe(400);
  expect((await p.call("DELETE", `/api/cylinders/${c.id}`)).status).toBe(409); await p.ok("PATCH", `/api/cylinders/${c.id}`, { undo: true }); expect(cylinders(id)[0]).toMatchObject({ psi: null, broken_on: null }); expect(db().prepare("select count(*) n from said where pour_id = ?").get(id)).toEqual({ n: 0 });
  await p.ok("DELETE", `/api/cylinders/${c.id}`); expect(cylinders(id)).toHaveLength(4);
});
test("a cylinder set aside with a reason no longer counts, and the record keeps both", async () => {
  const p = await signUp(), id = await pour(p, await job(p), await mixOf(p), "A", ago(9), { ages: [7, 7, 28, 28, 28] }); await broke(p, id, 7, 2900, ago(2)); await broke(p, id, 7, 1500, ago(2)); const low = (await p.ok("GET", `/api/pours/${id}`)).forecast.psi, bad = cylinders(id).find(c => c.psi === 1500)!;
  await p.ok("PATCH", `/api/cylinders/${bad.id}`, { aside: "Chipped end" }); expect((await p.ok("GET", `/api/pours/${id}`)).forecast.psi).toBeGreaterThan(low * 1.1);
  expect(db().prepare("select after from audit where workspace_id = ? and action = 'break.aside'").get(p.ws)).toEqual({ after: expect.stringContaining("Chipped end") }); expect(cylinders(id).find(c => c.id === bad.id)!.psi).toBe(1500);
});
test("the acceptance rule: one low test and three that average under the specified strength are both named", async () => {
  const p = await signUp(), rows = [[4500, 4500, 4500], [4100, 4100, 4100], [3300, 3300, 3300], [4400, 4400, 4400]]; await p.ok("POST", "/api/log", { save: true, text: ["Set,Project,Mix,Specified psi,Cast,28-day", ...rows.map((r, i) => `${i + 1},P,M,4000,${ago(60 - i)},${r.join(" / ")}`)].join("\n") });
  const s = standings(open(scoped(p.ws))); expect(s.map(x => x.judged!.low)).toEqual([false, false, true, false]); expect(s.map(x => x.judged!.short)).toEqual([false, false, true, true]); expect(s[2].judged!.average).toBeCloseTo(3966.67, 1);
});
test("what was said uses only what was known that day, and later results never change it", async () => {
  const p = await signUp(); await p.ok("POST", "/api/log", { text: oldLog(30), save: true }); const data = scoped(p.ws), f = open(data), old = f.pours[5], day = data.list<{ on_day: string }>("said", { where: { pour_id: old.id } })[0].on_day, then = sayOn(f, old, day)!;
  // on that day no 28-day result of this mix was in yet, or only the first ones
  expect(then.known).toBe(f.pours.filter(q => q.id !== old.id && new Date(day) >= new Date(new Date(q.cast_on).getTime() + 28 * 86400_000)).length); const without = open(data); without.pours = without.pours.slice(0, 6); expect(sayOn(without, old, day)!.psi).toBeCloseTo(then.psi, 6);
  const s = score(f, data.list("said", { limit: 1000 }), true)!; expect(s.n).toBe(30); expect(s.ours).toBeLessThan(0.08); expect(score(f, data.list("said", { limit: 1000 }), false)).toBeNull();
  const id = await pour(p, [...f.projects.keys()][0], [...f.mixes.keys()][0], "live", ago(8)); await broke(p, id, 7, 3300, ago(1)); expect(data.list<{ later: number }>("said", { where: { pour_id: id } })[0].later).toBe(0);
});
test("the notice is frozen, goes by email, is answered by link, and a newer one closes the old link", async () => {
  const p = await signUp("Millrace"), { pour: id, notice: n } = await notice(p, "Harbor Street"), text = await paper(await p.get(`/api/notices/${n.id}/file`));
  for (const w of ["Harbor Street", "Elena Voss", "4,000 psi at 28 days", "2,200 psi", "Forecast for the 28-day test", "SECRET-A", "This is a forecast, not a test result", "ACI 318-19", "Millrace", "take it as a hint"]) expect(text).toContain(w); expect(text).not.toContain("?");
  await p.ok("PATCH", `/api/pours/${id}`, { place: "Changed later" }); expect(await paper(await p.get(`/api/notices/${n.id}/file`))).not.toContain("Changed later");
  await p.ok("PATCH", `/api/notices/${n.id}`, { do: "send", to: "elena@example.com" }); const mail = lastMail("elena@example.com")!; expect(mail.subject).toContain("Harbor Street"); const t = /\/s\/([\w-]{22})/.exec(mail.body)![1], b = new Browser();
  expect(await paper(await b.get(`/api/shared/${t}`))).toContain("Harbor Street"); expect((await b.post(`/api/shared/${t}`, { answer: "nonsense", name: "E" })).status).toBe(400);
  for (const [k, words] of Object.entries(REPLIES)) { await b.ok("POST", `/api/shared/${t}`, { answer: k, name: "Elena Voss", note: "By Friday" }); expect(await paper(await b.get(`/api/shared/${t}`))).toContain(words); }
  const two = (await p.ok("POST", `/api/pours/${id}/notice`, {})).notice; expect(two.number).toBe(n.number + 1); expect(await why(await b.post(`/api/shared/${t}`, { answer: "noted", name: "E" }))).toEqual([409, expect.stringContaining("newer notice")]);
  const t2 = await link(p, two.id); await p.ok("PATCH", `/api/notices/${two.id}`, { do: "withdraw" }); expect((await b.get(`/api/shared/${t2}`)).status).toBe(404); expect((await p.call("PATCH", `/api/notices/${two.id}`, { do: "send", to: "elena@example.com" })).status).toBe(409);
});
test("no notice without an early break, nor after the deciding test", async () => {
  const p = await signUp(), project = await job(p), mix = await mixOf(p), a = await pour(p, project, mix, "A", ago(30)); expect(await why(await p.post(`/api/pours/${a}/notice`, {}))).toEqual([400, expect.stringContaining("first early break")]);
  for (let i = 0; i < 3; i++) await broke(p, a, 28, 4300, ago(2)); expect(await why(await p.post(`/api/pours/${a}/notice`, {}))).toEqual([409, expect.stringContaining("design-age test already")]); expect((await p.ok("GET", `/api/pours/${a}`)).test).toMatchObject({ psi: 4300, n: 3 });
});
test("every decision is written with a name, and can be taken back", async () => {
  const p = await signUp(), m = await join(p), id = await pour(p, await job(p), await mixOf(p)); for (const d of Object.keys(DECISIONS)) expect((await m.ok("PATCH", `/api/pours/${id}`, { decision: d, decision_note: "why" })).pour).toMatchObject({ decision: d, decided_by: m.email.split("@")[0] });
  expect((await p.ok("PATCH", `/api/pours/${id}`, { decision: null, decision_note: "" })).pour).toMatchObject({ decision: null, decided_by: null }); expect(db().prepare("select count(*) n from audit where workspace_id = ? and action = 'pour.decided'").get(p.ws)).toEqual({ n: Object.keys(DECISIONS).length + 1 });
});
test("sets, mixes and dates that would break the record are refused", async () => {
  const p = await signUp(), project = await job(p), mix = await mixOf(p, "A-1"), id = await pour(p, project, mix, "77"), other = await mixOf(p, "A-56", { design_age: 56 });
  expect(await why(await p.post("/api/pours", { project_id: project, mix_id: mix, label: "77", cast_on: ago(3) }))).toEqual([409, expect.stringContaining("already has a set 77")]); expect((await p.post("/api/pours", { project_id: project, mix_id: mix, label: "78", cast_on: ago(-5) })).status).toBe(400); expect((await p.post("/api/pours", { project_id: "nope", mix_id: mix, label: "79", cast_on: ago(1) })).status).toBe(404); expect((await p.post("/api/mixes", { code: "a-1", fc: 3000 })).status).toBe(409);
  expect(await why(await p.call("PATCH", `/api/mixes/${mix}`, { fc: 5000 }))).toEqual([409, expect.stringContaining("new code")]); expect((await p.call("DELETE", `/api/mixes/${mix}`)).status).toBe(409); await broke(p, id, 7, 3000, ago(1)); expect((await p.call("PATCH", `/api/pours/${id}`, { cast_on: ago(1) })).status).toBe(409); expect((await p.call("PATCH", `/api/pours/${id}`, { size: "6x12" })).status).toBe(409);
  // a set moved to a 56-day mix breaks at 56 days
  await p.ok("PATCH", `/api/pours/${id}`, { mix_id: other }); expect(cylinders(id).map(c => c.age)).toEqual([7, 56, 56, 56, 0]);
});
test("each cylinder size and design age that can be chosen works from the first break to the test", async () => {
  const p = await signUp(), project = await job(p); for (const [size, area] of [["4x8", 12.566], ["6x12", 28.274]] as const) for (const T of [28, 56]) { const id = await pour(p, project, await mixOf(p, `${size}-${T}`, { design_age: T }), `${size}-${T}`, ago(60), { size }); const c = cylinders(id), r = await p.ok("PATCH", `/api/cylinders/${c[0].id}`, { pounds: Math.round(3200 * area), broken_on: ago(53) }); expect(r.cylinder.psi).toBe(3200); expect(r.forecast.psi).toBeGreaterThan(3500); for (const x of c.filter(x => x.age === T)) await p.ok("PATCH", `/api/cylinders/${x.id}`, { psi: 4500, broken_on: ago(60 - T) }); expect((await p.ok("GET", `/api/pours/${id}`)).test).toMatchObject({ age: T, psi: 4500 }); }
});
test("only owners set how the lab works; the sample has work on every screen", async () => {
  const p = await signUp(), m = await join(p); expect((await m.call("PATCH", "/api/lab", { watch: 0.5 })).status).toBe(403); await p.ok("PATCH", "/api/lab", { watch: 0.5, ages: [3, 7, 28, 28, 0, 0] }); const id = await pour(p, await job(p), await mixOf(p)); expect(cylinders(id).map(c => c.age)).toEqual([3, 7, 28, 28, 0, 0]);
  const b = new Browser(); await b.ok("POST", "/api/sample"); const ws = (db().prepare("select workspace_id id from pour where label = '1201' order by created_at desc").get() as { id: string }).id, data = scoped(ws), f = open(data), s = standings(f, waiting);
  expect(s.length).toBeGreaterThan(8); expect(s.filter(x => x.level === "call").length).toBeGreaterThanOrEqual(1); expect(s.filter(x => x.level === "watch").length).toBeGreaterThanOrEqual(1); expect(s.filter(x => x.level === "fine").length).toBeGreaterThan(3); expect(data.count("notice")).toBe(2); const live = score(f, data.list("said", { limit: 1000 }), false)!, late = score(f, data.list("said", { limit: 1000 }), true)!; expect(live.n).toBeGreaterThan(8); expect(late.n).toBeGreaterThan(3); expect(live.shorts).toBeGreaterThan(0);
  const n = data.list<{ id: string }>("notice")[0]; expect(await paper(await b.get(`/api/notices/${n.id}/file`))).toContain("Harbor Street Garage");
});
