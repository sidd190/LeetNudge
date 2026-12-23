import assert from "node:assert/strict";
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { extname, resolve } from "node:path";
import { chromium } from "playwright";

const staticSite = new Set(["index.html", "site.css", "demo.js", "mark.png", "_trace/trace.js", "_trace/trace-view.js", "_trace/trace.css", "_trace/manrope.woff2","_trace/bricolage-grotesque.woff2","_trace/hop.svg","gsap.min.js","_trace/hint-library.js","LeetNudge.zip"]);
const mimeTypes = { ".svg":"image/svg+xml", ".woff2":"font/woff2", ".zip":"application/zip", ".html": "text/html", ".css": "text/css", ".js": "application/javascript", ".png": "image/png" };
const server = createServer(async (request, response) => {
  const path = new URL(request.url, "http://localhost").pathname;
  const file = path === "/" ? "index.html" : path.slice(1);
  if (!staticSite.has(file)) {
    response.writeHead(404).end();
    return;
  }
  const body = await readFile(resolve("dist/site", file));
  response.writeHead(200, { "Content-Type": mimeTypes[extname(file)] });
  response.end(body);
});
await new Promise((done) => server.listen(0, "127.0.0.1", done));

const extension = resolve("dist/extension");
let browser;
try {
  browser = await chromium.launchPersistentContext("", {
    channel: "chromium",
    executablePath: process.env.LEETNUDGE_CHROMIUM || undefined,
    ignoreDefaultArgs: ["--disable-extensions"],
    args: ["--disable-extensions-except=" + extension, "--load-extension=" + extension]
  });
  const errors = [];
  browser.on("page", (page) => page.on("pageerror", (error) => errors.push(error)));
  const site = await browser.newPage();
  const siteUrl = "http://127.0.0.1:" + server.address().port;
  const screenshotDir = process.env.LEETNUDGE_SCREENSHOTS;

  for (const width of [360, 1440]) {
    await site.setViewportSize({ width, height: 900 });
    await site.goto(siteUrl);
    await site.evaluate(()=>document.fonts.ready);
    await site.waitForTimeout(950);
    if(screenshotDir) await site.screenshot({path:resolve(screenshotDir, "hop-"+width+".png")});
    assert.match(await site.locator("h1").innerText(), /Stuck on\s+LeetCode/);
    assert.equal(await site.evaluate(() => document.documentElement.scrollWidth === window.innerWidth), true);
    await site.getByRole("button", { name: "Report a pair" }).click();
    assert.match(await site.locator('[data-trace="feedback"]').innerText(), /already stored/);
    await site.getByRole("button", { name: "Store value" }).press("Enter");
    assert.match(await site.locator('[data-trace="feedback"]').innerText(), /is absent/);
    await site.getByRole("button", { name: "Next step" }).press("Enter");
    await site.getByRole("button", { name: "Report a pair" }).click();
    assert.equal(await site.locator('[data-trace="values"] .matched').count(), 2);
    if (screenshotDir) await site.screenshot({ path: resolve(screenshotDir, `landing-${width}.png`), fullPage: true });
    await site.getByRole("button", { name: "Show takeaway" }).click();
    assert.match(await site.locator('[data-trace="feedback"]').innerText(), /before inserting/);
    await site.getByRole("button", { name: "New example" }).click();
    assert.match(await site.locator('[data-trace="progress"]').innerText(), /Step 1/);
    await site.getByRole("link", { name: "Install for Chrome" }).click();
    assert.match(site.url(), /#installation$/);
    await site.locator("#problems").selectOption("merge-intervals");
    await site.getByRole("button",{name:"Plan",exact:true}).click();
    assert.match(await site.locator("#clue").innerText(), /furthest/);
    const download = site.waitForEvent("download");
    await site.locator("[download]").click();
    assert.equal((await download).suggestedFilename(),"LeetNudge.zip");
  }

  const worker = browser.serviceWorkers()[0] ?? await browser.waitForEvent("serviceworker", { timeout: 8000 });
  await browser.route("https://leetcode.com/**", (route) => route.fulfill({
    contentType: "text/html",
    body: '<html><title>Two Sum</title><main><div data-track-load="description_content">Given an array of integers, find a pair that adds to the target.</div></main></html>'
  }));
  const exercise = await browser.newPage();
  await exercise.goto("https://leetcode.com/problems/two-sum/");

  const panel = await browser.newPage();
  const panelUrl = new URL("/panel.html", worker.url()).href;
  await panel.setViewportSize({ width: 360, height: 850 });
  await panel.goto(panelUrl);
  await exercise.bringToFront();
  const exerciseTab = await worker.evaluate(async () => (await chrome.tabs.query({ url: "https://leetcode.com/problems/two-sum/" }))[0]);
  await worker.evaluate((id) => chrome.tabs.update(id, { active: true }).then(() => undefined), exerciseTab.id);
  await panel.getByRole("heading", { name: "two sum", exact: true }).waitFor();
  assert.equal(await panel.evaluate(() => document.documentElement.scrollWidth === window.innerWidth), true);
  assert.equal(await panel.getByRole("button", { name: "02 Trace", exact: true }).isDisabled(), true);
  await panel.getByRole("button", { name: /Notice/ }).click();
  await panel.getByRole("button", { name: "02 Trace", exact: true }).click();
  assert.match(await panel.locator("#hint").innerText(), /when you reach 6/i);
  await panel.getByRole("button", { name: "Try a worked trace" }).click();
  await panel.getByRole("heading", { name: "Trace lab", exact: true }).waitFor();
  await panel.getByRole("combobox", { name: "Pattern" }).selectOption("stack");
  await panel.getByRole("button", { name: "Push" }).click();
  assert.match(await panel.locator('[data-trace="feedback"]').innerText(), /opening bracket/);
  if (screenshotDir) await panel.screenshot({ path: resolve(screenshotDir, "trace-lab-360.png") });
  await panel.getByRole("button", { name: "Practice", exact: true }).click();

  const attempt = panel.getByRole("textbox", { name: "Your attempt" });
  await attempt.fill("Store values already seen.");
  if (screenshotDir) await panel.screenshot({ path: resolve(screenshotDir, "extension-360.png") });
  await panel.getByRole("button", { name: "Revisit later" }).click();
  await panel.locator("#status").getByText("Saved for review in 24 hours.").waitFor();
  await panel.locator("#trail summary").click();
  await panel.locator("#routes").getByText("Saved").waitFor();
  assert.equal(await panel.locator("#routes a").count(),16);
  await panel.getByRole("button", { name: "Journal" }).click();
  assert.match(await panel.locator("#stats").innerText(), /1-day streak/);
  await panel.getByText("Store values already seen.").waitFor();
  if (screenshotDir) await panel.screenshot({ path: resolve(screenshotDir, "journal-360.png") });
  await worker.evaluate(async () => {
    const { history } = await chrome.storage.local.get("history");
    history["two-sum"].updatedAt = new Date(Date.now() - 90_000_000).toISOString();
    await chrome.storage.local.set({ history });
  });
  await panel.getByText("Recall the approach, then check").click();
  await panel.getByRole("button", { name: "I recalled it" }).click();
  await panel.getByText(/Next review:/).waitFor();
  const reviewed = await worker.evaluate(async () => (await chrome.storage.local.get("history")).history["two-sum"].review);
  assert.equal(reviewed.level, 1);
  assert.ok(reviewed.dueAt > Date.now() + 2 * 86_400_000);


  await panel.getByRole("button", { name: "Settings" }).click();
  await panel.getByRole("combobox", { name: "Time on this device" }).selectOption("18");
  await panel.getByRole("button", { name: "Save settings" }).click();
  await panel.locator("#status").getByText("Settings saved.", { exact: true }).waitFor();
  const nextAlarm = await worker.evaluate(() => chrome.alarms.get("leetnudge-reminder"));
  assert.ok(nextAlarm.scheduledTime > Date.now());
  assert.equal(new Date(nextAlarm.scheduledTime).getHours(), 18);
  if (screenshotDir) await panel.screenshot({ path: resolve(screenshotDir, "settings-360.png") });
  assert.deepEqual(errors, []);
  console.log("Browser checks passed for the landing and native extension page.");
} finally {
  await browser?.close();
  await new Promise((done) => server.close(done));
}
