import assert from "node:assert/strict";
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { extname, resolve } from "node:path";
import { chromium } from "playwright";

const staticSite = new Set(["index.html", "site.css", "demo.js", "mark.png"]);
const mimeTypes = { ".html": "text/html", ".css": "text/css", ".js": "application/javascript", ".png": "image/png" };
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
    assert.match(await site.locator("h1").innerText(), /Work the\s+problem/);
    assert.equal(await site.evaluate(() => document.documentElement.scrollWidth === window.innerWidth), true);
    await site.getByRole("button", { name: "Trace" }).click();
    assert.match(await site.locator("#demo-hint").innerText(), /previous step/);
    await site.getByRole("button", { name: "Plan" }).press("Enter");
    assert.match(await site.locator("#demo-hint").innerText(), /remember each/);
    if (screenshotDir) await site.screenshot({ path: resolve(screenshotDir, `landing-${width}.png`), fullPage: true });
    await site.getByRole("link", { name: "Install for Chrome" }).click();
    assert.match(site.url(), /#installation$/);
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
  assert.equal(await panel.getByRole("button", { name: /Trace/ }).isDisabled(), true);
  await panel.getByRole("button", { name: /Notice/ }).click();
  await panel.getByRole("button", { name: /Trace/ }).click();
  assert.match(await panel.locator("#hint").innerText(), /when you reach 6/i);
  const attempt = panel.getByRole("textbox", { name: "Your attempt" });
  await attempt.fill("Store values already seen.");
  if (screenshotDir) await panel.screenshot({ path: resolve(screenshotDir, "extension-360.png") });
  await panel.getByRole("button", { name: "Revisit later" }).click();
  await panel.getByRole("status").getByText("Saved for review in 24 hours.").waitFor();
  await panel.getByRole("button", { name: "Journal" }).click();
  assert.match(await panel.locator("#stats").innerText(), /1-day streak/);
  await panel.getByText("Store values already seen.").waitFor();
  if (screenshotDir) await panel.screenshot({ path: resolve(screenshotDir, "journal-360.png") });

  await panel.getByRole("button", { name: "Settings" }).click();
  await panel.getByRole("combobox", { name: "Time on this device" }).selectOption("18");
  await panel.getByRole("button", { name: "Save settings" }).click();
  await panel.getByRole("status").getByText("Settings saved.", { exact: true }).waitFor();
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
