import { api } from "@/server/api";
import { db } from "@/server/db";
import { Oops } from "@/server/errors";
import { nowIso, today } from "@/product/clock";
import { assertCanDelete } from "@/product/finished";
import { earlyDays, keep, standings } from "@/product/outlook";
import { type CylinderRow, labOf, type MixRow, open, PourChange, type PourRow, taken } from "@/product/store";
export const GET = api(({ ws, params }) => {
  const pour = ws.data.get<PourRow>("pour", params.id, "That pour"), s = standings(open(ws.data), p => p.id === pour.id)[0];
  return { pour, cylinders: s.cylinders, test: s.test ?? null, forecast: s.test || !s.early.length ? null : { psi: s.f.psi, low: s.f.low, high: s.f.high, short: s.o.short, under: s.o.low, average: s.o.average, level: s.level } };
});
export const PATCH = api(async ({ ws, params, body }) => {
  const old = ws.data.get<PourRow>("pour", params.id, "That pour"), v = await body(PourChange); if (v.project_id) ws.data.get("project", v.project_id, "That project"); if (v.mix_id) ws.data.get("mix", v.mix_id, "That mix");
  if (taken(ws, v.project_id ?? old.project_id, v.label ?? old.label, old.id)) throw new Oops(409, `This project already has a set ${v.label ?? old.label}.`);
  if (v.cast_on) { if (v.cast_on !== old.cast_on && v.cast_on > today(labOf(ws.data).timezone)) throw new Oops(400, "The cast date is in the future."); const first = ws.data.list<CylinderRow>("cylinder", { where: { pour_id: old.id } }).flatMap(c => c.broken_on ?? []).sort()[0]; if (first && v.cast_on >= first) throw new Oops(409, "A cylinder of this set was broken before that date."); }
  if (v.size && v.size !== old.size && ws.data.list<CylinderRow>("cylinder", { where: { pour_id: old.id } }).some(c => c.psi !== null)) throw new Oops(409, "Cylinders of this set are broken already, so the size stays as it is. Undo the results first.");
  const decided = "decision" in v, pour = ws.data.update<PourRow>("pour", old.id, { ...v, ...(decided && { decided_by: v.decision ? ws.userName : null, decided_at: v.decision ? nowIso() : null }) }), pick = (p: PourRow) => Object.fromEntries(Object.keys(v).map(k => [k, p[k as keyof PourRow]]));
  // the stored forecasts rest on the cast date and the mix
  if ((v.cast_on && v.cast_on !== old.cast_on) || (v.mix_id && v.mix_id !== old.mix_id)) { const f = open(ws.data), p = f.pours.find(x => x.id === pour.id)!, cyl = f.cylinders.get(p.id) ?? []; db().transaction(() => { db().prepare("delete from said where workspace_id = ? and pour_id = ?").run(ws.id, p.id); if (v.mix_id && v.mix_id !== old.mix_id) { const was = ws.data.get<MixRow>("mix", old.mix_id).design_age, T = f.mixes.get(p.mix_id)!.design_age; if (was !== T) for (const c of cyl) if (c.age === was && c.psi === null) ws.data.update("cylinder", c.id, { age: T }); } const g = open(ws.data); keep(ws.data, g, p, earlyDays(p, g.mixes.get(p.mix_id)!, g.cylinders.get(p.id) ?? [])); })(); }
  ws.record(decided ? "pour.decided" : "pour.changed", `Set ${pour.label}`, pick(old), pick(pour)); return { pour };
});
export const DELETE = api(({ ws, params }) => { const p = ws.data.get<PourRow>("pour", params.id, "That pour"); assertCanDelete(ws, p, "This set had a break, a decision or a notice."); ws.data.remove("pour", p.id); ws.record("pour.deleted", `Set ${p.label}`); });
