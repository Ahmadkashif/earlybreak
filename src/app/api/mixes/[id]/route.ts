import { api } from "@/server/api";
import { db } from "@/server/db";
import { Oops } from "@/server/errors";
import { MixChange, type MixRow } from "@/product/store";
export const GET = api(({ ws, params }) => ({ mix: ws.data.get<MixRow>("mix", params.id, "That mix") }));
const used = (ws: string, id: string) => (db().prepare("select count(*) n from pour where workspace_id = ? and mix_id = ?").get(ws, id) as { n: number }).n;
export const PATCH = api(async ({ ws, params, body }) => {
  const old = ws.data.get<MixRow>("mix", params.id, "That mix"), v = await body(MixChange);
  if (((v.fc && v.fc !== old.fc) || (v.design_age && v.design_age !== old.design_age)) && used(ws.id, old.id)) throw new Oops(409, "Pours of this mix are on file, so its strength and design age stay as they are. Add the changed mix under a new code.");
  if (v.code && db().prepare("select 1 from mix where workspace_id = ? and lower(code) = lower(?) and id <> ?").get(ws.id, v.code, old.id)) throw new Oops(409, `There is already a mix called ${v.code}.`);
  const mix = ws.data.update<MixRow>("mix", old.id, v), pick = (m: MixRow) => Object.fromEntries(Object.keys(v).map(k => [k, m[k as keyof MixRow]])); ws.record("mix.changed", mix.code, pick(old), pick(mix)); return { mix };
});
export const DELETE = api(({ ws, params }) => { const m = ws.data.get<MixRow>("mix", params.id, "That mix"), n = used(ws.id, m.id); if (n) throw new Oops(409, `${n} ${n === 1 ? "set uses" : "sets use"} this mix, so it can't be deleted.`); ws.data.remove("mix", m.id); ws.record("mix.deleted", m.code); });
