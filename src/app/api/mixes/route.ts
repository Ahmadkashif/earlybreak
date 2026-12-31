import { api } from "@/server/api";
import { db } from "@/server/db";
import { Oops } from "@/server/errors";
import { every, type MixRow, NewMix } from "@/product/store";
export const GET = api(({ ws }) => ({ mixes: ws.data.list<MixRow>("mix", every) }));
export const POST = api(async ({ ws, body }) => {
  const v = await body(NewMix); if (db().prepare("select 1 from mix where workspace_id = ? and lower(code) = lower(?)").get(ws.id, v.code)) throw new Oops(409, `There is already a mix called ${v.code}.`);
  const mix = ws.data.insert<MixRow>("mix", v); ws.record("mix.added", mix.code); return { mix };
});
