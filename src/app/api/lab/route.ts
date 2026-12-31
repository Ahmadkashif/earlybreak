import { api } from "@/server/api";
import { LabChange, type LabRow, labOf } from "@/product/store";
export const GET = api(({ ws }) => ({ lab: labOf(ws.data) }));
/** How the lab works is for owners to set. */
export const PATCH = api(async ({ ws, body }) => {
  const v = await body(LabChange), old = labOf(ws.data), lab = ws.data.update<LabRow>("lab", old.id, { ...v }), pick = (l: LabRow) => Object.fromEntries(Object.keys(v).map(k => [k, l[k as keyof LabRow]]));
  ws.record("lab.changed", null, pick(old), pick(lab)); return { lab };
}, { owner: true });
