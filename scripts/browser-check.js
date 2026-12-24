import assert from "node:assert/strict";
import { createServer } from "node:http";
import { mkdtemp, mkdir, copyFile, readFile, rm } from "node:fs/promises";
import { extname, resolve } from "node:path";
import { chromium } from "playwright";

const staticSite = new Set([
  "index.html",
  "site.css",
  "demo.js",
  "mark.png",
  "_trace/trace.js",
  "_trace/trace-view.js",
  "_trace/trace.css",
  "_trace/manrope.woff2",
  "_trace/bricolage-grotesque.woff2",
  "_trace/hop.svg",
  "gsap.min.js",
  "ScrollTrigger.min.js",
  "lenis.min.js",
  "scenes.js",
  "_trace/hint-library.js",
  "_trace/course.js",
  "_trace/catalog.js",
  "_trace/pond.js",
  "LeetNudge.zip",
]);
const mimeTypes = {
  ".svg": "image/svg+xml",
  ".woff2": "font/woff2",
  ".zip": "application/zip",
  ".html": "text/html",
  ".css": "text/css",
  ".js": "application/javascript",
  ".png": "image/png",
};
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
import { tmpdir, homedir } from "node:os";
const profile = await mkdtemp(resolve(tmpdir(), "leetnudge-test-"));
let browser;
try {
  if (process.env.LEETNUDGE_LIVE) {
    const file = "app.leetnudge.coach.json";
    for (const dir of ["", "google-chrome-for-testing", "chromium", "google-chrome"]) {
      const hosts = resolve(profile, dir, "NativeMessagingHosts");
      await mkdir(hosts, { recursive: true });
      await copyFile(
        resolve(homedir(), ".config/google-chrome/NativeMessagingHosts", file),
        resolve(hosts, file),
      );
    }
  }
  browser = await chromium.launchPersistentContext(profile, {
    env: { ...process.env, XDG_CONFIG_HOME: profile },
    channel: "chromium",
    executablePath: process.env.LEETNUDGE_CHROMIUM || undefined,
    ignoreDefaultArgs: ["--disable-extensions"],
    args: ["--disable-background-timer-throttling","--disable-renderer-backgrounding","--disable-backgrounding-occluded-windows","--disable-extensions-except=" + extension, "--load-extension=" + extension],
  });
  const errors = [];
  browser.on("page", (page) =>
    page.on("pageerror", (error) => {
      console.log(page.url(), error.stack, error.location);
      errors.push(error);
    }),
  );
  const site = await browser.newPage();
  const siteUrl = "http://127.0.0.1:" + server.address().port;
  const screenshotDir = process.env.LEETNUDGE_SCREENSHOTS;

  for (const width of [360, 1440]) {
    await site.setViewportSize({ width, height: 900 });
    await site.goto(siteUrl);
    await site.evaluate(() => document.fonts.ready);
    await site.waitForTimeout(950);
    if (screenshotDir) await site.screenshot({ path: resolve(screenshotDir, "hop-" + width + ".png") });
    assert.match(await site.locator("h1").innerText(), /Just a nudge/);
    assert.equal(await site.evaluate(() => document.documentElement.scrollWidth === window.innerWidth), true);
    await site.locator("#pads button").nth(1).click();
    await site.locator("#pads button").nth(3).click();
    assert.match(await site.locator("#challenge").textContent(), /Solved/);
    await site.getByRole("button", { name: "Report a pair" }).click();
    assert.match(await site.locator('[data-trace="feedback"]').innerText(), /already stored/);
    await site.getByRole("button", { name: "Store value" }).press("Enter");
    assert.match(await site.locator('[data-trace="feedback"]').innerText(), /is absent/);
    await site.getByRole("button", { name: "Next step" }).press("Enter");
    await site.getByRole("button", { name: "Report a pair" }).click();
    assert.equal(await site.locator('[data-trace="values"] .matched').count(), 2);
    if (screenshotDir)
      await site.screenshot({ path: resolve(screenshotDir, `landing-${width}.png`), fullPage: true });
    await site.getByRole("button", { name: "Show takeaway" }).click();
    assert.match(await site.locator('[data-trace="feedback"]').innerText(), /before inserting/);
    await site.getByRole("button", { name: "New example" }).click();
    assert.match(await site.locator('[data-trace="progress"]').innerText(), /Step 1/);
    await site.getByRole("link", { name: "Install for Chrome" }).click();
    assert.match(site.url(), /#installation$/);
    await site.getByRole("button", { name: "NeetCode 250" }).click();
    assert.equal(await site.locator("#problems option").count(), 250);
    await site.locator("#clues button").first().click();
    await site.locator("#problems").selectOption("merge-intervals");
    assert.equal(await site.locator('#clues [aria-expanded="true"]').count(), 0);
    assert.match(await site.locator("#hint-plan").textContent(), /furthest/);
    await site.getByRole("button", { name: "Verify" }).click();
    assert.match(await site.locator("#question").innerText(), /\[3, 3\]/);
    const download = site.waitForEvent("download");
    await site.locator("[download]").click();
    assert.equal((await download).suggestedFilename(), "LeetNudge.zip");
  }

  const worker =
    browser.serviceWorkers()[0] ?? (await browser.waitForEvent("serviceworker", { timeout: 8000 }));
  await browser.route("https://leetcode.com/**", (route) =>
    route.fulfill({
      contentType: "text/html",
      body: '<html><title>Two Sum</title><main><div data-track-load="description_content">Given an array of integers, find a pair that adds to the target.</div></main></html>',
    }),
  );
  const exercise = await browser.newPage();
  await exercise.goto("https://leetcode.com/problems/two-sum/");

  const panel = await browser.newPage();
  const panelUrl = new URL("/panel.html", worker.url()).href;
  await panel.setViewportSize({ width: 360, height: 850 });
  await panel.goto(panelUrl);
  panel.setDefaultTimeout(8500);
  await exercise.bringToFront();
  const exerciseTab = await worker.evaluate(
    async () => (await chrome.tabs.query({ url: "https://leetcode.com/problems/two-sum/" }))[0],
  );
  await worker.evaluate(
    (id) => chrome.tabs.update(id, { active: true }).then(() => undefined),
    exerciseTab.id,
  );
  await panel.getByRole("heading", { name: "Two Sum", exact: true }).waitFor();
  assert.equal(await panel.evaluate(() => document.documentElement.scrollWidth === window.innerWidth), true);
  assert.equal(await panel.getByRole("button", { name: "02 Trace", exact: true }).isDisabled(), true);
  if (screenshotDir) await panel.screenshot({ path: resolve(screenshotDir, "practice.png") });
  const prereq = panel.locator("#notes button").first();
  assert.doesNotMatch(await panel.locator("#notes").textContent(), /complements/);
  await prereq.click();
  assert.match(await prereq.textContent(), /complements/);
  await prereq.click();
  assert.doesNotMatch(await prereq.textContent(), /complements/);
  await panel.getByRole("button", { name: /Notice/ }).click();
  await panel.getByRole("button", { name: "02 Trace", exact: true }).click();
  assert.match(await panel.locator("#hint").innerText(), /when you reach 6/i);
  await panel.locator("[data-task=explain]").click();
  assert.match(await panel.locator("#reply").innerText(), /Checking first/);
  assert.match(await panel.locator("#description").inputValue(), /Given an array/);
  await panel.locator("#conceal").click();
  assert.equal(await panel.locator("#reply").isHidden(), true);
  await panel.locator("[data-view=roadmap]").click();
  for (const [key, count] of [
    ["neetcode250", 250],
    ["striver", 179],
    ["blind75", 75],
    ["neetcode150", 150],
  ]) {
    await panel.locator("#sheet").selectOption(key);
    assert.equal(await panel.locator("#topics a").count(), count);
  }
  await panel.locator("#platform").selectOption("native");
  assert.equal(
    await panel.locator("#topics a").first().getAttribute("href"),
    "https://neetcode.io/problems/duplicate-integer/question",
  );
  await panel.locator("#platform").selectOption("lc");
  await panel.locator("#search").fill("two sum");
  assert.equal(await panel.locator("#topics a").count(), 2);
  await panel.locator("#search").fill("");
  await panel.locator(".sheet-row button").first().click();
  assert.equal(await panel.locator(".sheet-row .spoiler").count(), 3);
  if (screenshotDir) await panel.screenshot({ path: resolve(screenshotDir, "roadmap.png") });
  await panel.locator("[data-view=interview]").click();
  await panel.locator("#start").click();
  await panel.locator("#answer").fill("Are indices distinct?");
  await panel.locator("#advance").click();
  if (screenshotDir) await panel.screenshot({ path: resolve(screenshotDir, "interview.png") });
  await panel.locator("#finish").click();
  assert.match(await panel.locator("#transcript").textContent(), /Are indices distinct/);
  assert.equal(await panel.locator("#recap-notes .spoiler").count(), 3);
  await panel.locator("#reset").click();
  await panel.locator("[data-view=practice]").click();
  console.log("Extension ID", new URL(worker.url()).hostname);
  if (process.env.LEETNUDGE_LIVE) {
    await panel.locator("#mode").selectOption("codex");
    await panel.locator("[data-level='0']").click();
    await panel.locator("[data-level='0']:enabled").waitFor({ timeout: 95000 });
    const reply = await panel.locator("#hint").innerText();
    console.log(reply);
    assert.doesNotMatch(reply, /unavailable|error|unreachable/i);
    await panel.locator("#mode").selectOption("offline");
  }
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
  await panel.getByRole("button", { name: "Journal" }).click();
  assert.match(await panel.locator("#stats").innerText(), /1-day streak/);
  await panel.getByText("Saved attempt", { exact: true }).click();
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
  const reviewed = await worker.evaluate(
    async () => (await chrome.storage.local.get("history")).history["two-sum"].review,
  );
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
  await panel.locator("[data-view=practice]").click();
  await panel.locator("#paste").click();
  await panel.locator("#title").fill("Find the peak");
  await panel.locator("#statement").fill("Find a local maximum");
  await panel.locator("#custom button").click();
  await panel.locator("[data-record=solved]").click();
  await panel.locator("#status").getByText("Solved attempt saved.").waitFor();
  await panel.locator("[data-view=journal]").click();
  await panel.locator("#entries a").getByText("Find the peak").click();
  assert.equal(await panel.locator("#description").inputValue(), "Find a local maximum");
  await panel.locator("#paste").click();
  await panel.locator("[data-record=solved]").click();
  await panel.getByText("Solved attempt saved.").waitFor();
  await panel.locator("[data-view=roadmap]").click();
  await panel.getByText("1 of 150 solved").waitFor();
  await panel.locator("#sheet").selectOption("blind75");
  await panel.getByText("1 of 75 solved").waitFor();
  await panel.setViewportSize({width:320,height:750});
  for (const view of ["practice", "roadmap", "interview", "journal", "settings", "lab"]) {
    await panel.locator("[data-view=" + view + "]").press("Enter");
    assert.equal(await panel.evaluate(() => document.documentElement.scrollWidth), 320, view);
  }
  await panel.locator("[data-view=practice]").click();
  await browser.route("https://codeforces.com/**", (route) =>
    route.fulfill({
      contentType: "text/html",
      body: '<div class="problem-statement"><div class="title">A. Watermelon</div>Divide the watermelon.</div>',
    }),
  );
  await exercise.goto("https://codeforces.com/problemset/problem/4/A");
  await panel.getByRole("heading", { name: "A. Watermelon" }).waitFor();
  await panel.waitForFunction(() =>
    document.querySelector("#description").value.includes("Divide the watermelon"),
  );
  await browser.route("https://neetcode.io/**", (route) =>
    route.fulfill({ contentType: "text/html", body: "<h1>Two Sum</h1>" }),
  );
  await exercise.goto("https://neetcode.io/problems/two-integer-sum/question");
  await panel.getByRole("heading", { name: "Two Sum", exact: true }).waitFor();
  assert.equal(await panel.locator("#notes .spoiler").count(), 3);
  await panel.reload();
  await panel.getByRole("heading",{name:"Two Sum",exact:true}).waitFor();
  await panel.locator("[data-view=roadmap]").click();
  await panel.getByText("1 of 75 solved").waitFor();
  assert.equal(await panel.locator("#sheet").inputValue(), "blind75");
  assert.deepEqual(errors, []);
  console.log("Browser checks passed for the landing and native extension page.");
} finally {
  await browser?.close();
  await rm(profile, { recursive: true, force: true });
  await new Promise((done) => server.close(done));
}
