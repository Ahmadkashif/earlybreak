import { api } from "@/server/api";
import { every, NewProject, type ProjectRow } from "@/product/store";
export const GET = api(({ ws }) => ({ projects: ws.data.list<ProjectRow>("project", every) }));
export const POST = api(async ({ ws, body }) => { const project = ws.data.insert<ProjectRow>("project", await body(NewProject)); ws.record("project.added", project.name); return { project }; });
