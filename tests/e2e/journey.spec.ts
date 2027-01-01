import { readFileSync } from "node:fs";
import { expect, type Page, test } from "@playwright/test";
import { addDays, today } from "../../src/product/clock";
import { pdfText } from "../pdf";
import { checkPage, lastMail, linkIn, newEmail, openMenu, password, signIn, signUp } from "./helpers";

// Each run has its own address, so the sign-up limit does not stop the tests.
test.beforeEach(async ({ context }, info) => {
  await context.setExtraHTTPHeaders({ "x-forwarded-for": `10.1.${info.workerIndex}.${info.parallelIndex + info.testId.charCodeAt(0) + info.testId.charCodeAt(5)}` });
});

const APP = ["/app", "/app/breaks", "/app/new", "/app/paste", "/app/mixes", "/app/projects", "/app/score", "/app/lab", "/app/history", "/app/settings", "/app/account"];
const sample = async (page: Page) => { await page.goto("/"); await page.getByRole("button", { name: "Open the sample lab" }).click(); await page.waitForURL("**/app"); };
const openAll = (page: Page) => page.evaluate(() => document.querySelectorAll("main details").forEach(d => { (d as HTMLDetailsElement).open = true; }));
const saved = async (page: Page, name: string) => { const d = page.waitForEvent("download"); await page.getByRole("link", { name, exact: true }).click(); return readFileSync(await (await d).path()); };
// The days go by New York, where a new workspace starts.
const ago = (n: number) => addDays(today("America/New_York"), -n);
/** An old log: ten finished pours that gain about half from day 7, and one that waits. */
const LOG = ["Set\tProject\tMix\tf'c\tDate cast\tLocation\t7-day\t28-day", ...Array.from({ length: 10 }, (_, i) => { const seven = 2900 + ((i * 370) % 500), end = Math.round((seven * 1.5) / 10) * 10; return `${901 + i}\tQuay Street Offices\t4000-B\t4000\t${ago(120 - i * 8)}\tFooting ${i + 1}\t${seven}\t${end - 60} / ${end} / ${end + 60}`; }), `911\tQuay Street Offices\t4000-B\t4000\t${ago(3)}\tLevel 1 slab\t\t`, "912\tQuay Street Offices\t4000-B\tstrong\tsometime\t\t\t"].join("\n");

test("a lab's first pour: the old log, a set by phone, the load, the decision, the engineer's answer and day 28", async ({ page, browser }) => {
  test.setTimeout(240_000);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => { if (m.type() === "error") errors.push(m.text()); });
  const email = await signUp(page, "Owner", "Harrow Testing");

  // the old log teaches the mix
  await expect(page.getByRole("heading", { name: "Two ways to begin" })).toBeVisible(); await page.getByRole("link", { name: "Paste your break log" }).click();
  await page.getByLabel("Paste from your spreadsheet").fill(LOG); await page.getByRole("button", { name: "Look at the list" }).click(); await expect(page.getByText(/11 sets understood/)).toBeVisible(); await expect(page.locator(".wrong li").first()).toContainText("Row 13"); await checkPage(page);
  await page.getByRole("button", { name: "Add 11 sets" }).click(); await page.waitForURL("**/app"); await expect(page.getByRole("link", { name: "Set 911, Level 1 slab" })).toBeVisible();
  await page.goto("/app/mixes"); await expect(page.getByRole("row", { name: /4000-B/ })).toContainText(/gains (4[5-9]|5[0-5])%/);
  await page.goto("/app/score"); await expect(page.getByRole("heading", { name: "Worked out afterwards: 10 pours" })).toBeVisible(); await expect(page.getByText(/Said at the time/)).toHaveCount(0);

  // the engineer's address, then a set cast a week ago
  await page.goto("/app/projects"); await page.getByRole("link", { name: "Quay Street Offices" }).click(); await page.getByLabel("Engineer of record").fill("Lee Marsh"); await page.getByLabel("Engineer's email").fill("lee@example.com"); await page.getByRole("button", { name: "Save project" }).click(); await expect(page.getByText("Saved.")).toBeVisible();
  await page.goto("/app/new"); await page.getByLabel("Set number").fill("913"); await page.getByLabel("Cast on").fill(ago(7)); await page.getByLabel("Where it was placed").fill("Level 2 slab"); await page.getByLabel("Break them at").fill("7, 28, 28, 28, spare, soon"); await page.getByRole("button", { name: "Add set" }).click(); await expect(page.getByRole("alert").filter({ hasText: '"soon" is not an age' })).toBeVisible();
  await page.getByLabel("Break them at").fill("7, 28, 28, 28, spare"); await page.getByRole("button", { name: "Add set" }).click(); await page.waitForURL("**/app/p/*"); await expect(page.locator(".cyls > li")).toHaveCount(5); await expect(page.getByRole("heading", { name: "Waiting for the first break" })).toBeVisible(); const set = page.url();

  // at the press: a wrong load, undone, then the right one
  await page.goto("/app"); await page.getByRole("link", { name: "1 break due" }).click(); const load = page.getByRole("textbox", { name: "Cylinder 1 of set 913, load in pounds" }), save = page.getByRole("button", { name: "Save cylinder 1 of set 913" });
  await load.fill("39,000"); await save.click(); await expect(page.locator(".then").filter({ hasText: "On track" })).toBeVisible(); await page.getByRole("button", { name: "Undo cylinder 1 of set 913" }).click(); await expect(load).toHaveValue("");
  await load.fill("27,270"); await save.click(); await expect(page.locator(".done")).toContainText("2,170 psi"); await expect(page.locator(".then").filter({ hasText: "Likely short" })).toBeVisible(); await checkPage(page);

  // the pour, the chart by keyboard, a decision with a name
  await page.goto("/app"); const card = page.locator(".alerts li"); await expect(card).toContainText("Likely short"); await expect(card).toContainText("1 spare left"); await card.getByRole("link", { name: "Decide what to do" }).click(); await page.waitForURL("**/app/p/*#do");
  await expect(page.locator(".verdict")).toContainText("expected on day 28"); await expect(page.locator(".hints")).toContainText("Break a spare on"); const slide = page.getByRole("slider"); await slide.focus(); await page.keyboard.press("Home"); await expect(page.locator(".curve output")).toContainText(/about .*psi/); await expect(page.getByText("Strength on day 1", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Save decision" }).click(); await expect(page.getByRole("alert").filter({ hasText: "Choose what you will do." })).toBeVisible();
  await page.getByRole("radio", { name: "Tell the engineer" }).check(); await page.getByLabel("Why, in a line").fill("Caps looked fine."); await page.getByRole("button", { name: "Save decision" }).click(); await expect(page.locator(".made")).toContainText("Tell the engineer. Caps looked fine."); await expect(page.locator(".made")).toContainText("Owner"); await openAll(page); await checkPage(page);

  // the notice: by mail, by link, answered without an account
  await page.getByLabel("What you want to tell the engineer").fill("We suggest breaking the spare at 14 days."); await page.getByRole("button", { name: "Write the notice" }).click(); await page.waitForURL("**/app/n/*"); await expect(page.getByRole("heading", { name: "Set 913 will probably end short of 4,000 psi" })).toBeVisible(); await expect(page.locator(".sheet .curve output")).toContainText("8 times out of 10");
  const words = (t: string) => t.match(/between ([\d,]+) and ([\d,]+)/)!.slice(1).join(" "); expect(words(await page.locator(".sheet .curve output").innerText())).toBe(words(await page.locator(".sheet .facts").last().innerText()));
  await page.getByRole("button", { name: "Send by email" }).click(); await expect(page.getByText(/^Sent\.|kept in the outbox/)).toBeVisible(); expect(lastMail("lee@example.com")).toContain("913");

  const url = linkIn(lastMail("lee@example.com")), other = await browser.newContext(), eng = await other.newPage(), res = await eng.goto(url);
  expect(res!.headers()["x-robots-tag"]).toContain("noindex"); await expect(eng.getByRole("heading", { level: 1 })).toHaveText("Set 913 will probably end short of 4,000 psi"); await expect(eng.getByText("We suggest breaking the spare at 14 days.")).toBeVisible(); await checkPage(eng);
  await eng.getByLabel("Your name").fill("Lee Marsh"); await eng.getByRole("button", { name: "Send answer" }).click(); await expect(eng.getByRole("alert").filter({ hasText: "Choose one of the answers." })).toBeVisible(); await eng.getByLabel("Please break a spare early").check(); await eng.getByRole("button", { name: "Send answer" }).click(); await expect(eng.getByText(/Lee Marsh, .*Please break a spare early/)).toBeVisible(); await checkPage(eng);
  await page.goto("/app"); await expect(page.locator(".heard")).toContainText("Lee Marsh: Please break a spare early"); await page.locator(".heard a").click(); await expect(page.locator("blockquote")).toContainText("Lee Marsh"); expect((await pdfText(new Uint8Array(await saved(page, "Download the PDF")))).join(" ")).toContain("913");
  await page.getByRole("button", { name: "Withdraw" }).click(); await page.getByRole("button", { name: /^Yes/ }).click(); await expect(page.getByText(/It was withdrawn/)).toBeVisible(); expect((await eng.goto(url))!.status()).toBe(404); await other.close();

  // one odd cylinder set aside with a reason, and counted again
  await page.goto(set); await page.getByRole("button", { name: "Change cylinder 1" }).click(); await checkPage(page); await page.getByLabel("Reason not to count this cylinder").fill("Chipped end"); await page.getByRole("button", { name: "Don't count it" }).click(); await expect(page.locator(".cyls")).toContainText("Not counted: Chipped end"); await expect(page.getByRole("heading", { name: "Waiting for the first break" })).toBeVisible();
  await page.getByRole("button", { name: "Change cylinder 1" }).click(); await page.getByRole("button", { name: "Count this cylinder again" }).click(); await expect(page.locator(".verdict")).toContainText("Likely short");

  // the same sheet again a month on: day 28 of a pour that was forecast from the log
  await page.goto("/app/paste"); await page.getByLabel("Paste from your spreadsheet").fill(LOG.split("\n").slice(0, 12).join("\n")); await page.getByRole("button", { name: "Look at the list" }).click(); await expect(page.getByText("Already on file").first()).toBeVisible();
  const csv = (await saved(page, "download it as a spreadsheet")).toString(); expect(csv).toContain("913,Quay Street Offices,4000-B"); expect(csv).toContain("27270,2170");
  await page.goto("/app/lab"); await page.getByLabel("Chance of ending short, percent").fill("20"); await page.getByRole("button", { name: "Save", exact: true }).click(); await expect(page.getByText("Saved. New sets use it from now on.")).toBeVisible(); await page.reload(); await expect(page.getByLabel("Chance of ending short, percent")).toHaveValue("20");
  await page.goto("/app/history"); await expect(page.getByText(/Lee Marsh/).first()).toBeVisible();

  // a colleague joins from the link in the message
  const guest = newEmail("guest");
  await page.goto("/app/settings");
  await page.getByLabel("Email of the person to invite").fill(guest); await page.getByRole("button", { name: "Invite", exact: true }).click(); await expect(page.getByText(guest)).toBeVisible();
  const theirs = await (await browser.newContext()).newPage(); await theirs.goto(linkIn(lastMail(guest)));
  await expect(theirs.getByRole("heading", { name: "Join Harrow Testing" })).toBeVisible(); await checkPage(theirs);
  await theirs.getByLabel("Your name").fill("Guest"); await theirs.getByLabel("Password").fill(password); await theirs.getByRole("button", { name: "Create account and join" }).click();
  await theirs.waitForURL("**/app"); await expect(theirs.getByRole("link", { name: /Set 913/ }).first()).toBeVisible();
  await theirs.goto(set); await theirs.getByText("Change this set", { exact: true }).click(); await expect(theirs.getByText("This set had a break, a decision or a notice. Only an owner can delete it. Ask Owner.")).toBeVisible(); await expect(theirs.getByRole("button", { name: "Delete set" })).toHaveCount(0);
  await theirs.getByRole("button", { name: "Change cylinder 1" }).click(); await theirs.getByRole("button", { name: "Undo the break" }).click(); await theirs.getByRole("button", { name: "Type or change cylinder 1" }).click(); await expect(theirs.getByText("It was broken once. Only an owner can remove it. Ask Owner.")).toBeVisible(); await expect(theirs.getByRole("button", { name: "Remove this cylinder" })).toHaveCount(0); await checkPage(theirs);
  await theirs.goto("/app/lab"); await expect(theirs.getByText("Only owners can change this.")).toBeVisible(); await theirs.goto("/app/settings"); await expect(theirs.getByRole("button", { name: "Delete workspace" })).toHaveCount(0); await theirs.context().close();

  // forget the password, come back, and the work is still there
  await openMenu(page); const more = page.locator("header summary"); if (await more.count()) await more.first().click();
  await page.getByRole("button", { name: "Sign out" }).click(); await page.waitForURL("**/");
  await page.goto("/forgot"); await page.getByLabel("Email").fill(email); await page.getByRole("button", { name: "Send me a link" }).click(); await expect(page.getByText("a link is on its way")).toBeVisible();
  await page.goto(linkIn(lastMail(email))); await page.getByLabel("New password").fill("a brand new password"); await page.getByRole("button", { name: "Save new password" }).click(); await page.waitForURL("**/sign-in?reset=1");
  await signIn(page, email, "a brand new password"); await expect(page.getByRole("link", { name: /Set 913/ }).first()).toBeVisible();
  await page.goto("/app/settings"); const zip = page.waitForEvent("download"); await page.getByRole("link", { name: "Download everything" }).click(); expect((await zip).suggestedFilename()).toMatch(/\.zip$/);
  await page.getByRole("button", { name: "Delete workspace" }).click(); await page.getByRole("button", { name: "Yes, delete workspace" }).click(); await page.waitForURL("**/welcome");
  expect(errors).toEqual([]);
});

test("the building on the home page moves with the real sums, by keyboard", async ({ page }) => {
  await page.goto("/"); const say = page.locator(".ground output"), early = page.getByLabel(/The 7-day break/), day = page.getByLabel(/Days since the pour/);
  await expect(say).toContainText("Likely short"); await expect(say).toContainText("Nothing stands on it yet"); await day.focus(); await page.keyboard.press("End"); await expect(say).toContainText("3 floors stand on it"); await expect(page.getByRole("img", { name: /3 floors stand on the level 4 slab/ })).toBeVisible();
  await early.focus(); await page.keyboard.press("End"); await expect(say).toContainText("On track"); await checkPage(page); await page.keyboard.press("Home"); await expect(say).toContainText("Likely short"); await checkPage(page);
  const load = page.getByLabel(/Load when it broke/); await load.fill("36,000"); await expect(page.locator(".atpress")).toContainText("2,860 psi"); await load.fill("12"); await expect(page.locator(".atpress")).toContainText("between 6,000 and 90,000"); await checkPage(page);
  await page.goto("/pricing"); for (const [n, plan] of [["60", "Bench, $99"], ["70", "Branch, $199"], ["310", "Busy branch, $399"], ["1600", "More than our largest plan"]]) { await page.getByRole("slider").fill(n); await expect(page.locator(".fit output")).toContainText(plan); }
});

test("on a phone the links are behind one Menu button", async ({ page }, info) => {
  await page.goto("/");
  const button = page.getByRole("button", { name: "Menu", exact: true }), link = page.locator("header").getByRole("link", { name: "Help" });
  if (info.project.name !== "phone") { await expect(button).toBeHidden(); await expect(link).toBeVisible(); return; }
  await expect(link).toBeHidden();
  expect((await page.locator("header").first().boundingBox())!.height).toBeLessThan(80);
  await button.click(); await checkPage(page);
  await page.keyboard.press("Escape"); await expect(link).toBeHidden(); await expect(button).toBeFocused();
  await button.click(); await link.click();
  await page.waitForURL("**/help");
  await page.goto("/contact");
  await page.getByLabel("Your name").fill("Sam");
  await page.getByLabel("Email").fill("sam@example.com");
  await page.getByLabel("Message").fill("Hello there");
  await page.getByRole("button", { name: "Send message" }).click();
  await expect(page.getByText("Your message is saved")).toBeVisible();
});

test("wrong password says so", async ({ page }) => {
  await page.goto("/sign-in");
  await page.getByLabel("Email").fill("nobody@example.com");
  await page.getByLabel("Password").fill("not the password");
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page.getByRole("alert").filter({ hasText: "Invalid email or password" })).toBeVisible();
});

test("every page is accessible and fits the screen", async ({ page }) => {
  test.setTimeout(180_000);
  for (const path of ["/", "/how-it-works", "/pricing", "/method", "/help", "/contact", "/privacy", "/terms", "/sign-up", "/sign-in", "/forgot", "/reset", "/no-such-page"]) { await page.goto(path); await openAll(page); await checkPage(page); }
  await signUp(page);
  for (const path of APP) { await page.goto(path); await openAll(page); await checkPage(page); }
});

test("every page of the sample is full, accessible and fits the screen", async ({ page }) => {
  test.setTimeout(240_000);
  await sample(page);
  for (const path of APP.slice(0, -1)) { await page.goto(path); await openAll(page); await checkPage(page); await expect(page.locator("main .empty")).toHaveCount(0); }
  const visit = async (from: string, link: string) => { await page.goto(from); const to = await page.locator(link).first().getAttribute("href"); await page.goto(to!); await openAll(page); await checkPage(page); await expect(page.locator("main .empty")).toHaveCount(0); };
  await visit("/app", ".alerts h3 a"); await visit("/app", ".pours a"); await visit("/app", ".pours.done a"); await visit("/app", ".heard a"); await visit("/app/mixes", ".mixes th a >> nth=1"); await visit("/app/projects", ".projects h2 a");
  await page.goto("/app"); await page.locator(".alerts h3 a").first().click(); await page.waitForURL("**/app/p/*"); await page.getByRole("button", { name: /cylinder 2$/ }).click(); await expect(page.locator(".cyledit")).toBeVisible(); await checkPage(page);
});
