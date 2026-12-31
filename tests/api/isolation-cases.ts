import { pdf, type Person, upload } from "./helpers";
import { cylinders, job, mixOf, notice, pour } from "./lab";

const set = async (p: Person) => pour(p, await job(p, "SECRET-A"), await mixOf(p), "SECRET-A");
/**
 * One line for each address with an id in it. `make` creates the thing as its owner and returns its address.
 * The isolation test tries every method on it from another workspace. A route that is missing here fails the test.
 */
export const cases: Record<string, { make: (p: Person) => Promise<string>; change?: unknown }> = {
  "/api/files/[id]": { make: async (p) => `/api/files/${(await p.ok("POST", "/api/files", upload("secret.pdf", pdf))).file.id}` },
  "/api/projects/[id]": { make: async (p) => `/api/projects/${await job(p, "SECRET-A")}`, change: { name: "stolen" } },
  "/api/mixes/[id]": { make: async (p) => `/api/mixes/${await mixOf(p, "SECRET-A")}`, change: { code: "stolen" } },
  "/api/pours/[id]": { make: async (p) => `/api/pours/${await set(p)}`, change: { label: "stolen" } },
  "/api/pours/[id]/cylinders": { make: async (p) => `/api/pours/${await set(p)}/cylinders`, change: { age: 14 } },
  "/api/pours/[id]/notice": { make: async (p) => `/api/pours/${(await notice(p, "SECRET-A")).pour}/notice`, change: { note: "stolen" } },
  "/api/cylinders/[id]": { make: async (p) => `/api/cylinders/${cylinders(await set(p))[0].id}`, change: { psi: 9999 } },
  "/api/notices/[id]": { make: async (p) => `/api/notices/${(await notice(p, "SECRET-A")).notice.id}`, change: { do: "withdraw" } },
  "/api/notices/[id]/file": { make: async (p) => `/api/notices/${(await notice(p, "SECRET-A")).notice.id}/file` },
};

/** Routes that do not need a workspace. Everything else must answer 401 to a stranger. */
export const open = ["/api/auth/[...all]", "/api/health", "/api/sample", "/api/billing/webhook", "/api/shared/[token]", "/api/contact"];
