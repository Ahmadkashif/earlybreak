import { api } from "@/server/api";
import { ProjectChange, type ProjectRow } from "@/product/store";
export const GET = api(({ ws, params }) => ({ project: ws.data.get<ProjectRow>("project", params.id, "That project") }));
export const PATCH = api(async ({ ws, params, body }) => {
  const old = ws.data.get<ProjectRow>("project", params.id, "That project"), v = await body(ProjectChange), project = ws.data.update<ProjectRow>("project", old.id, v), pick = (p: ProjectRow) => Object.fromEntries(Object.keys(v).map(k => [k, p[k as keyof ProjectRow]]));
  ws.record("project.changed", project.name, pick(old), pick(project)); return { project };
});
/** Takes its sets, breaks and notices with it, so only an owner may. */
export const DELETE = api(({ ws, params }) => { const p = ws.data.remove<ProjectRow>("project", params.id, "That project"); ws.record("project.deleted", p.name); }, { owner: true });
