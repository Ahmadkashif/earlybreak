import type { Metadata } from "next";
import { LabForm } from "@/client/lab";
import { ZONES } from "@/product/clock";
import { agesOf, labOf } from "@/product/store";
import { pageWorkspace } from "@/server/page";
export const metadata: Metadata = { title: "How the lab works" };
export default async function Page() {
  const ws = await pageWorkspace(), l = labOf(ws.data), lab = { timezone: l.timezone, address: l.address, phone: l.phone, email: l.email, size: l.size, ages: agesOf(l), watch: l.watch };
  return <div className="narrow"><h1>How the lab works</h1>{ws.role === "owner" ? <LabForm lab={lab} zones={ZONES.map(z => [z[0], z[1]])} /> : <><p>Only owners can change this.</p><dl className="facts"><div><dt>Usual cylinders</dt><dd>{lab.size.replace("x", " x ")} in</dd></div><div><dt>Usual breaks</dt><dd>{lab.ages.map(a => a || "spare").join(", ")}</dd></div><div><dt>A pour needs a look from</dt><dd>{Math.round(lab.watch * 100)}%</dd></div><div><dt>Time zone</dt><dd>{ZONES.find(z => z[0] === lab.timezone)?.[1]}</dd></div></dl></>}</div>;
}
