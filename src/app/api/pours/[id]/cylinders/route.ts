import { z } from "zod";
import { api } from "@/server/api";
import { Oops } from "@/server/errors";
import { type CylinderRow, type PourRow } from "@/product/store";
/** One more cylinder for this set: a spare that was found, or one for another age. */
export const POST = api(async ({ ws, params, body }) => {
  const p = ws.data.get<PourRow>("pour", params.id, "That pour"), { age } = await body(z.object({ age: z.coerce.number().int("Use whole days").min(0).max(365).default(0) })), have = ws.data.list<CylinderRow>("cylinder", { where: { pour_id: p.id }, order: "seq" }); if (have.length >= 24) throw new Oops(409, "A set can have at most 24 cylinders.");
  const cylinder = ws.data.insert<CylinderRow>("cylinder", { pour_id: p.id, seq: (have.at(-1)?.seq ?? 0) + 1, age }); ws.record("cylinder.added", `Set ${p.label}`, undefined, { age: age || "spare" }); return { cylinder };
});
