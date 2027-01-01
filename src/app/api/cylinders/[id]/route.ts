import { api } from "@/server/api";
import { db } from "@/server/db";
import { Oops } from "@/server/errors";
import { assertCanDelete } from "@/product/finished";
import { keep, standings } from "@/product/outlook";
import { BreakIn, type CylinderRow, days, type MixRow, open, type PourRow, resultOf } from "@/product/store";
/** A result, a correction, a new age, or a reason not to count it. Answers with what it means for the pour. */
export const PATCH = api(async ({ ws, params, body }) => {
  const old = ws.data.get<CylinderRow>("cylinder", params.id, "That cylinder"), p = ws.data.get<PourRow>("pour", old.pour_id, "That pour"), v = await body(BreakIn), now = open(ws.data).now, change = resultOf(p, old, v, now, ws.userName); if (!Object.keys(change).length) throw new Oops(400, "Type a load or a strength.");
  return db().transaction(() => {
    const cylinder = ws.data.update<CylinderRow>("cylinder", old.id, change), f = open(ws.data), T = ws.data.get<MixRow>("mix", p.mix_id).design_age, touched = [old.broken_on, cylinder.broken_on].filter((d): d is string => !!d && days(p.cast_on, d) < T);
    // later stored forecasts of this pour rest on this break too
    const later = (db().prepare("select on_day from said where workspace_id = ? and pour_id = ?").all(ws.id, p.id) as { on_day: string }[]).map(s => s.on_day).filter(d => touched.some(t => d >= t)); keep(ws.data, f, p, [...new Set([...touched, ...later])].sort());
    const pick = (c: CylinderRow) => Object.fromEntries(Object.keys(change).filter(k => k !== "by_name").map(k => [k, c[k as keyof CylinderRow]])); ws.record(v.undo ? "break.undone" : v.aside ? "break.aside" : v.age !== undefined && change.psi === undefined ? "cylinder.changed" : old.psi === null ? "break.saved" : "break.changed", `Set ${p.label}, cylinder ${old.seq}`, old.psi === null && !v.undo ? undefined : pick(old), pick(cylinder));
    const s = standings(f, x => x.id === p.id)[0]; return { cylinder, test: s.test ? Math.round(s.test.psi / 10) * 10 : null, fc: s.mix.fc, T, forecast: s.test || !s.early.length ? null : { psi: s.f.psi, low: s.f.low, high: s.f.high, short: s.o.short, level: s.level } };
  })();
});
export const DELETE = api(({ ws, params }) => { const c = ws.data.get<CylinderRow>("cylinder", params.id, "That cylinder"), p = ws.data.get<PourRow>("pour", c.pour_id); if (c.psi !== null) throw new Oops(409, "This cylinder is broken already. Set it aside with a reason instead."); assertCanDelete(ws, c, "This cylinder was broken once.", "remove it"); ws.data.remove("cylinder", c.id); ws.record("cylinder.deleted", `Set ${p.label}, cylinder ${c.seq}`); });
