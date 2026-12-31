import { api } from "@/server/api";
import { makeNotice, NewNotice } from "@/product/notice";
export const POST = api(async ({ ws, params, body }) => ({ notice: makeNotice(ws, params.id, await body(NewNotice)) }));
