import type { Metadata } from "next";
import { PasteLog } from "@/client/lab";
import { BACK } from "@/product/log";
import { pageWorkspace } from "@/server/page";
export const metadata: Metadata = { title: "Paste a break log" };
export default async function Page() {
  await pageWorkspace();
  return <div className="narrow"><div><h1>Paste a break log</h1><p>Old pours teach us your mixes and don&apos;t count towards your plan. Paste the same sheet again next week: only what is new is added.</p></div><PasteLog example={"Set\tProject\tMix\tSpecified psi\tCast\tLocation\t7-day\t28-day\n1242\tHarbor Street Garage\t4000-SL50\t4000\t12/1/2026\tLevel 4 slab\t2,660\t4,120 / 4,180 / 4,090\n1243\tHarbor Street Garage\t4000-SL50\t4000\t12/18/2026\tLevel 5 slab\t2,810\t"} />
    <section><h2>Good to know</h2><ul className="plainlist"><li>Several results at one age go in one cell: 4,120 / 4,180 / 4,090.</li><li>A dash, or nothing, means not broken yet.</li><li>For the latest {BACK} pours of a list we also work out what we would have said at the time, for your score. Those are kept apart from forecasts made on the day.</li><li>You can take the whole log out again: <a href="/api/log" download>download it as a spreadsheet</a>.</li></ul></section></div>;
}
