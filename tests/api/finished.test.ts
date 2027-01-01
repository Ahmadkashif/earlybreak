import { readFileSync } from "node:fs";
import { expect, test } from "vitest";
import { REPLIES } from "@/product/store";
import { db } from "@/server/db";
import { Browser, join, type Person, signUp } from "./helpers";
import { broke, cylinders, job, link, mixOf, notice, oldLog, pour } from "./lab";

const mark = (table: "pour" | "cylinder", id: string) => (db().prepare(`select finished_at v from ${table} where id = ?`).get(id) as { v: string | null }).v;
const remove = async (p: Person, path: string) => { const r = await p.call("DELETE", `/api/${path}`); return [r.status, r.status === 200 ? "" : (await r.json()).error]; };
const name = (p: Person) => p.email.split("@")[0];
const noSet = (o: Person) => [403, `This set had a break, a decision or a notice. Only an owner can delete it. Ask ${name(o)}.`];
const noCylinder = (o: Person) => [403, `This cylinder was broken once. Only an owner can remove it. Ask ${name(o)}.`];

test("a member removes a cylinder and a set until the first break, and an undo does not bring that back", async () => {
  const o = await signUp(), m = await join(o), project = await job(o), mix = await mixOf(o), id = await pour(m, project, mix), twice = await pour(m, project, mix);
  expect(await remove(m, `pours/${twice}`)).toEqual([200, ""]); const spare = cylinders(id).at(-1)!; expect(await remove(m, `cylinders/${spare.id}`)).toEqual([200, ""]);
  const c = cylinders(id)[0]; await broke(m, id, c.age, 2500); expect((await remove(m, `cylinders/${c.id}`))[0]).toBe(409); expect(await remove(m, `pours/${id}`)).toEqual(noSet(o));
  const at = mark("cylinder", c.id); expect(at).not.toBeNull(); await m.ok("PATCH", `/api/cylinders/${c.id}`, { undo: true }); // a typing mistake can still be undone
  expect(mark("cylinder", c.id)).toBe(at); expect(await remove(m, `cylinders/${c.id}`)).toEqual(noCylinder(o)); expect(await remove(m, `pours/${id}`)).toEqual(noSet(o));
  expect(await remove(m, `cylinders/${cylinders(id)[1].id}`)).toEqual([200, ""]); // one that was never broken
  const stranger = await signUp(); for (const path of [`pours/${id}`, `cylinders/${c.id}`]) expect((await remove(stranger, path))[0]).toBe(404);
  expect(await remove(o, `cylinders/${c.id}`)).toEqual([200, ""]); expect(await remove(o, `pours/${id}`)).toEqual([200, ""]);
});

test("a decision that was taken back, a notice and a set from an old log need an owner too", async () => {
  const o = await signUp(), m = await join(o), id = await pour(m, await job(o), await mixOf(o));
  await m.ok("PATCH", `/api/pours/${id}`, { decision: "engineer", decision_note: "" }); await m.ok("PATCH", `/api/pours/${id}`, { decision: null, decision_note: "" }); expect(await remove(m, `pours/${id}`)).toEqual(noSet(o));
  const n = await notice(o, "Pier 4"); expect(await remove(m, `pours/${n.pour}`)).toEqual(noSet(o));
  await o.ok("POST", "/api/log", { text: oldLog(1), save: true }); const old = db().prepare("select id from pour where workspace_id = ? and label = 'L1'").get(o.ws) as { id: string }; expect(await remove(m, `pours/${old.id}`)).toEqual(noSet(o));
  for (const x of [id, n.pour, old.id]) expect(await remove(o, `pours/${x}`)).toEqual([200, ""]);
});

test("an engineer who changes the answer leaves the earlier one in the history, whole", async () => {
  const o = await signUp(), n = (await notice(o)).notice, token = await link(o, n.id), long = "Wait for the spare. ".repeat(90).trim(), b = new Browser();
  await b.ok("POST", `/api/shared/${token}`, { answer: "call", name: "Elena Voss", note: long }); await b.ok("POST", `/api/shared/${token}`, { answer: "noted", name: "Sam Reed", note: "" });
  expect(db().prepare("select answer, answer_name from notice where id = ?").get(n.id)).toEqual({ answer: "noted", answer_name: "Sam Reed" });
  expect(db().prepare("select user_name who, after from audit where workspace_id = ? and action = 'notice.answered' order by id").all(o.ws)).toEqual([{ who: "Elena Voss (by link)", after: `${REPLIES.call}. ${long}` }, { who: "Sam Reed (by link)", after: REPLIES.noted }]);
});

test("the upgrade marks what was broken, decided or undone before it, and leaves two sets with one number alone", async () => {
  const o = await signUp(), a = await job(o, "A"), b = await job(o, "B"), mix = await mixOf(o), undo = async (id: string) => { const c = cylinders(id)[0]; await broke(o, id, c.age, 2500); await o.ok("PATCH", `/api/cylinders/${c.id}`, { undo: true }); };
  const broken = await pour(o, a, mix, "1"), undone = await pour(o, a, mix, "2"), back = await pour(o, a, mix, "3"), fresh = await pour(o, a, mix, "22"), same = await pour(o, a, mix, "4"), twin = await pour(o, b, mix, "4");
  await broke(o, broken, cylinders(broken)[0].age, 2500); await undo(undone); await undo(same);
  for (const decision of ["engineer", null]) await o.ok("PATCH", `/api/pours/${back}`, { decision, decision_note: "" }); await o.ok("PATCH", `/api/pours/${fresh}`, { decision: null, decision_note: "" });
  db().prepare("insert into audit (workspace_id, user_name, action, subject, after) values (?, 'Sam', 'notice.answered', 'Set 22', 'Plain words')").run(o.ws); // not every line of the history is JSON
  db().exec("drop trigger cylinder_finished; drop trigger cylinder_finished_new; drop trigger pour_finished; drop trigger notice_finished; alter table cylinder drop column finished_at; alter table pour drop column finished_at"); db().exec(readFileSync("migrations/0102_finished.sql", "utf8"));
  expect([broken, undone, back, fresh, same, twin].map((x) => !!mark("pour", x))).toEqual([true, true, true, false, false, false]);
  expect([broken, undone, back, same].map((x) => cylinders(x).map((c) => !!mark("cylinder", c.id)).indexOf(true))).toEqual([0, 0, -1, -1]);
  expect(cylinders(broken).filter((c) => mark("cylinder", c.id))).toHaveLength(1);
});
