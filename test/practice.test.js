import assert from "node:assert/strict";
import test from "node:test";
import { dayKey, dueForReview, offlineHint, problemFromUrl, rateReview, recordAttempt, reviewDueAt, streak, longestStreak, mergeEntry } from "../extension/practice.js";
import { getAiHint, parseTrace, readModel } from "../extension/coach.js";

test("problem context accepts LeetCode problem routes and rejects lookalikes", () => {
  assert.deepEqual(problemFromUrl("https://leetcode.com/problems/two-sum/submissions/?envId=daily"), {
    slug: "two-sum", url: "https://leetcode.com/problems/two-sum/", title: "two sum"
  });
  assert.equal(problemFromUrl("https://leetcode.cn/problems/two-sum/").slug, "two-sum");
  for (const url of ["http://leetcode.com/problems/two-sum", "https://leetcode.com.evil.invalid/problems/two-sum", "https://leetcode.com/problemset/"]) {
    assert.equal(problemFromUrl(url), null);
  }
});

test("the journal updates a problem, deduplicates dates and preserves practice days", () => {
  const problem = problemFromUrl("https://leetcode.com/problems/two-sum/");
  const first = new Date(2026, 11, 31, 23);
  const second = new Date(2027, 0, 1, 10);
  const third = new Date(2027, 0, 2, 10);
  let history = recordAttempt({}, problem, "revisit", " try a set ", first);
  history = recordAttempt(history, problem, "revisit", "use a map", first);
  history = recordAttempt(history, problem, "revisit", " use a map ", second);
  const entry = history[problem.slug];
  assert.deepEqual(entry.days, ["2026-12-31", "2027-01-01"]);
  assert.equal(entry.note, "use a map");
  assert.equal(streak(entry.days, third), 2);
  assert.equal(streak(entry.days, new Date(2027, 0, 3)), 0);
  assert.equal(dayKey(third), "2027-01-02");
  assert.equal(dueForReview(entry, third.getTime() - 1), false);
  assert.equal(dueForReview(entry, third.getTime()), true);
  assert.equal(dueForReview({ ...entry, status: "solved" }, third.getTime()), false);
});

test("practice levels give distinct actions without a provider", () => {
  assert.equal(new Set([0, 1, 2].map(offlineHint)).size, 3);
  assert.equal(offlineHint(3), "");
  assert.match(offlineHint(1, "two-sum"), /when you reach 6/i);
  assert.equal(offlineHint(1, "unknown-slug"), offlineHint(1));
});

test("coach sends bounded exercise text to a fixed origin without keeping answers", async () => {
  const problem = { slug: "test", title: "test", description: "x".repeat(8100) };
  let requests = 0;
  const provider = async (url, init) => {
    requests++;
    assert.equal(url, "https://api.openai.com/v1/chat/completions");
    assert.equal(init.redirect, "error");
    assert.equal(init.headers.Authorization, "Bearer test-key");
    const payload = JSON.parse(init.body);
    assert.equal(payload.model, "test-model");
    assert.equal(JSON.parse(payload.messages[1].content).description.length, 6000);
    return Response.json({ choices: [{ message: { content: "Trace a smaller input." } }] });
  };
  const params = { problem, key: "test-key", model: "test-model", level: 1, note: "A note" };
  assert.equal(await getAiHint(params, provider), "Trace a smaller input.");
  assert.equal(requests, 1);
  await assert.rejects(getAiHint({ ...params, level: 2 }, async () => new Response(null, { status: 429 })), /quota/);
  assert.equal(readModel("bad/url"), "");
});

test("journal copies merge without losing practice days, and streaks survive gaps", () => {
  const phone = { days: ["2027-01-01"], updatedAt: "2027-01-01T10:00:00Z", note: "old" };
  const laptop = { days: ["2027-01-02"], updatedAt: "2027-01-02T10:00:00Z", note: "new" };
  for (const merged of [mergeEntry(phone, laptop), mergeEntry(laptop, phone)])
    assert.deepEqual(merged, { ...laptop, days: ["2027-01-01", "2027-01-02"] });
  assert.equal(longestStreak(["2027-03-01", "2026-12-31", "2027-01-01", "2027-01-02", "2027-01-02"]), 3);
  assert.equal(longestStreak([]), 0);
});

test("model traces are bounded and unreadable ones are rejected", () => {
  const step = { note: "n", arrays: [{ name: "a", values: [1, 2], active: [1, "x"] }], vars: { seen: { 2: 0 } } };
  const trace = parseTrace("```json\n" + JSON.stringify({ title: "t", steps: Array(99).fill(step) }) + "\n```");
  assert.equal(trace.steps.length, 40);
  assert.deepEqual(trace.steps[0].arrays[0], { name: "a", values: ["1", "2"], active: [1] });
  assert.deepEqual(trace.steps[0].vars, [["seen", '{"2":0}']]);
  assert.throws(() => parseTrace("not json"), /readable/);
  assert.throws(() => parseTrace('{"steps":[]}'), /no steps/);
});

test("due notes from older releases keep their schedule and a recalled review raises the interval", () => {
  const problem = problemFromUrl("https://leetcode.com/problems/two-sum/");
  const createdAt = new Date("2026-12-01T12:00:00Z");
  const day = 86_400_000;
  const due = new Date(createdAt.getTime() + day);
  const initial = recordAttempt({}, problem, "revisit", "Keep the complement", createdAt);
  assert.equal(reviewDueAt(initial[problem.slug]), due.getTime());
  assert.equal(rateReview(initial, problem.slug, true, createdAt), null);
  const first = rateReview(initial, problem.slug, true, due);
  assert.equal(first[problem.slug].review.dueAt, due.getTime() + 3 * day);
  assert.equal(rateReview(first, problem.slug, true, due), null);
  const retry = rateReview(first, problem.slug, false, new Date(due.getTime() + 3 * day));
  assert.equal(retry[problem.slug].review.dueAt, due.getTime() + 4 * day);
  assert.equal(retry[problem.slug].note, "Keep the complement");
});
