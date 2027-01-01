import { stress } from "../engine/accept.ts";
import { db } from "../server/db.ts";
import type { Scoped } from "../server/scoped.ts";
import { record } from "../server/audit.ts";
import { addDays, atMoment, today } from "./clock.ts";
import { answerNotice, makeNotice } from "./notice.ts";
import { earlyDays, keep } from "./outlook.ts";
import { type Actor, labOf, type MixRow, open, type PourRow, type ProjectRow } from "./store.ts";

/** Fills a sample workspace. Used by "try it with sample data" and by `npm run seed`. Every name is made up. */
export function seedSample({ id, data }: { id: string; data: Scoped }) {
  const LAB = "Millrace Materials Testing", WHO = "Priya Shah", TECH = "Marcus Bell"; db().prepare("update organization set name = ? where id = ? and exists (select 1 from workspace w where w.id = organization.id and w.sample = 1)").run(LAB, id);
  const as = (userName: string): Actor & { name: string } => ({ id, name: LAB, userName, data, record: (action, subject, before, after) => record({ workspaceId: id, userId: null, userName }, action, subject, before, after) }), ws = as(WHO);
  let a = 20270104; const u = () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }, z = () => Math.sqrt(-2 * Math.log(1 - u())) * Math.cos(2 * Math.PI * u());
  const lab = labOf(data); data.update("lab", lab.id, { address: "212 Millrace Road, Springfield", phone: "555-0163", email: "lab@example.com" }); const now = today(lab.timezone);
  const project = (name: string, number: string, client: string, contractor: string, engineer: string) => data.insert<ProjectRow>("project", { name, number, client, contractor, engineer, engineer_email: `${engineer.split(" ")[0].toLowerCase()}@example.com`, created_at: `${addDays(now, -170)}T14:00:00.000Z` });
  const P = [project("Harbor Street Garage", "26-114", "City of Springfield", "Dunmore Builders", "Elena Voss"), project("Northfield Clinic", "26-131", "Northfield Health", "Tamarack Construction", "Owen Pryce"), project("Route 9 Bridge Deck", "26-098", "County Public Works", "Keystone Civil", "Elena Voss"), project("Cedar Row Apartments", "26-140", "Cedar Row Partners", "Dunmore Builders", "Hana Lind")];
  const mix = (code: string, supplier: string, fc: number, cement: number, slag: number, ash: number, water: number, design_age = 28) => data.insert<MixRow>("mix", { code, supplier, fc, cement, slag, ash, water, design_age });
  const M: [MixRow, number, number][] = [[mix("4000-SL50", "Bayside Ready Mix", 4000, 290, 290, 0, 250), 0.13, 0.46], [mix("5000-A20", "Bayside Ready Mix", 5000, 520, 0, 130, 265), 0.17, 0.33], [mix("4500-AE", "Quarry Lane Concrete", 4500, 470, 0, 120, 255), 0.15, 0.31], [mix("3000-FND", "Quarry Lane Concrete", 3000, 420, 0, 90, 275), 0.24, 0.29], [mix("8000-COL", "Bayside Ready Mix", 8000, 610, 200, 60, 265, 56), 0.14, 0.42]];
  // project, mix, where. The garage gets the most, so its mix is the best known.
  const PLAN: [number, number, string[]][] = [[0, 0, ["Level 1 slab, bay A", "Level 1 slab, bay C", "Level 2 slab, bay A", "Level 2 slab, bay B", "Ramp, lower half", "Level 3 slab, bay A", "Level 3 slab, bay B", "Ramp, upper half"]], [1, 1, ["Mat, north", "Mat, south", "Shear wall 1", "Shear wall 2", "Second floor deck"]], [2, 2, ["Deck pour 1", "Deck pour 2", "Barrier, east", "Approach slab"]], [3, 3, ["Footings, building A", "Footings, building B", "Stem walls, A", "Slab on grade, A"]], [0, 4, ["Columns, level 1", "Columns, level 2", "Columns, level 3"]]];
  let n = 0; const made = new Map<string, PourRow>();
  const pour = (p: number, m: number, place: string, ago: number, given?: { x?: number; seven?: number; also?: number; spare?: number }) => {
    const [mx, over, gain] = M[m], T = mx.design_age, cast = addDays(now, -ago), label = String(1201 + n++), x = given?.x ?? Math.log(mx.fc) + over + 0.075 * z(), g = gain + 0.04 * z(), at = (age: number) => Math.exp(x - (T === 56 ? 0.75 : 1) * g * (Math.sqrt(T / age) - 1)), stamp = `${cast}T19:${10 + (n % 45)}:00.000Z`;
    const row = data.insert<PourRow>("pour", { project_id: P[p].id, mix_id: mx.id, label, place, cast_on: cast, slump: Math.round((4 + 2 * u()) * 4) / 4, air: m === 2 ? Math.round((5 + 2 * u()) * 10) / 10 : Math.round((1.5 + u()) * 10) / 10, temp: Math.round(58 + 18 * u()), ticket: String(480_200 + n * 37), imported: ago >= T ? 1 : 0, created_at: stamp, updated_at: stamp }); made.set(label, row);
    [7, ...(given?.also ? [given.also] : []), T, T, T, ...Array.from({ length: given?.spare ?? 1 }, () => 0)].forEach((age, i) => {
      const on = age ? addDays(cast, age) : ""; if (!age || on > now || (on === now && (age === 7 || n % 2))) return void data.insert("cylinder", { pour_id: row.id, seq: i + 1, age });
      const want = age === 7 && given?.seven ? given.seven : at(age) * Math.exp(0.028 * z()), pounds = Math.round((want * Math.PI * 4) / 10) * 10; data.insert("cylinder", { pour_id: row.id, seq: i + 1, age, broken_on: on, pounds, psi: stress(pounds, 4), fracture: ["Type 1, cones at both ends", "Type 3, columnar cracks", "Type 2, cone at one end"][Math.floor(u() * 3)], by_name: TECH, updated_at: `${on}T14:05:00.000Z` });
    }); return row;
  };
  // five months of finished work, then the open pours
  for (let ago = 150; ago > 27; ago -= 3) { const k = Math.floor(u() * 11), [p, m, w] = PLAN[k < 5 ? 0 : k < 7 ? 1 : k < 9 ? 2 : k < 10 ? 3 : 4]; if (ago > 45 || m !== 0) pour(p, m, w[n % w.length], ago, n === 17 ? { x: Math.log(3760) } : undefined); }
  pour(1, 1, "Second floor deck", 21); pour(0, 0, "Level 3 slab, bay B", 19, { also: 14 }); pour(2, 2, "Deck pour 3", 16); const second = pour(0, 0, "Level 4 slab, bay A", 13, { x: Math.log(3980), seven: 2440, spare: 2 }); pour(3, 3, "Stem walls, building B", 12); pour(0, 4, "Columns, level 4", 11); const weak = pour(0, 0, "Level 4 slab, bay B", 8, { x: Math.log(3700), seven: 2170, spare: 2 }); pour(1, 1, "Shear wall 3", 7); pour(2, 2, "Deck pour 4", 7); pour(3, 3, "Slab on grade, B", 4); pour(0, 0, "Level 5 slab, bay A", 1, { spare: 2 });
  const f = open(data); for (const p of f.pours) { const m = f.mixes.get(p.mix_id)!; keep(data, f, p, earlyDays(p, m, f.cylinders.get(p.id)!)); }
  // this lab typed its breaks as they happened, except for the first weeks, which came from an old log
  db().prepare("update said set later = case when on_day < ? then 1 else 0 end where workspace_id = ?").run(addDays(now, -105), id);
  as(TECH).record("log.added", null, undefined, `${n} sets`);
  const say = (p: PourRow, on: string, when: string, then: () => void) => atMoment(`${on}T${when}:00.000Z`, then);
  say(second, addDays(now, -5), "15:20", () => { data.update("pour", second.id, { decision: "engineer", decision_note: "Bay A is under the crane pad. Elena wants to know before Friday's pour.", decided_by: WHO, decided_at: `${addDays(now, -5)}T15:10:00.000Z` }); const one = makeNotice(ws, second.id, { note: "We will break one spare at 14 days and send you the result." }); data.update("notice", one.id, { sent_to: "elena@example.com", sent_at: `${addDays(now, -5)}T15:20:00.000Z` }); answerNotice(id, one, { answer: "early", name: "Elena Voss", note: "Yes, please break one at 14 days. Keep the other until I have seen it." }); record({ workspaceId: id, userId: null, userName: "Elena Voss (by link)" }, "notice.answered", `Set ${second.label}, notice ${one.number}`, undefined, "Please break a spare early"); });
  const spare = data.list<{ id: string; age: number; psi: number | null }>("cylinder", { where: { pour_id: second.id }, order: "seq" }).find(c => c.age === 0); if (spare) data.update("cylinder", spare.id, { age: 14 }); ws.record("cylinder.changed", `Set ${second.label}`, { age: 0 }, { age: 14 });
  data.update("pour", weak.id, { decision: "engineer", decision_note: "Lowest 7-day of this mix so far. Cylinders and caps looked fine.", decided_by: WHO, decided_at: `${addDays(now, -1)}T16:30:00.000Z` }); ws.record("pour.decided", `Set ${weak.label}`, undefined, { decision: "engineer" }); makeNotice(ws, weak.id, { note: "Two spares are in the curing room. We suggest breaking one at 14 days." });
}
