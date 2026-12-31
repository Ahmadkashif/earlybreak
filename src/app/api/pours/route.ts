import { api } from "@/server/api";
import { addPour, every, NewPour, type PourRow, roomFor } from "@/product/store";
export const GET = api(({ ws }) => ({ pours: ws.data.list<PourRow>("pour", { order: "cast_on", ...every }) }));
export const POST = api(async ({ ws, body }) => { const v = await body(NewPour); roomFor(ws); const pour = addPour(ws, v); ws.record("pour.added", `Set ${pour.label}`); return { pour }; });
