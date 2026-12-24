import { neetcode } from "../extension/catalog.js";
import test from "node:test";
import assert from "node:assert/strict";
import { course, sheets } from "../extension/course.js";
import { manualProblem, problemFromUrl, offlineHint } from "../extension/practice.js";
import { messagesFor } from "../extension/coach.js";

test("sheet coverage, unique exercises and offline spoiler content", () => {
  for (const [key, count] of Object.entries({
    neetcode150: 150,
    neetcode250: 250,
    blind75: 75,
    striver: 179,
  })) {
    const keys = sheets[key].rows.map(([slug]) => slug);
    assert.equal(keys.length, count);
    assert.equal(new Set(keys).size, count);
    assert.ok(keys.every((slug) => course.has(slug)));
  }
  assert.equal(course.size, 349);
  for (const [slug, item] of course) {
    assert.equal(problemFromUrl(item.url)?.slug, slug);
    assert.ok(item.concept && item.example && item.plan);
    const hints = [0, 1, 2].map((i) => offlineHint(i, slug));
    assert.ok(hints.every(Boolean));
    assert.equal(new Set(hints).size, 3);
    assert.ok(item.explanation.includes(hints[2]));
    assert.doesNotMatch(item.explanation, /undefined/);
  }
});

test("contest routes strip query strings and use separate journal namespaces", () => {
  const inputs = [
    "codeforces.com/contest/12/problem/A",
    "atcoder.jp/contests/abc123/tasks/abc123_a",
    "www.hackerrank.com/challenges/a/problem",
    "cses.fi/problemset/task/1234/",
    "www.codechef.com/problems/TEST",
  ];
  const problems = inputs.map((host) => problemFromUrl("https://" + host + "?ref=123"));
  assert.equal(new Set(problems.map((p) => p.slug)).size, 5);
  assert.equal(problems[0].slug, problemFromUrl("https://codeforces.com/problemset/problem/12/A").slug);
  assert.ok(problems.every((p) => !p.url.includes("?")));
  assert.equal(problemFromUrl("https://codeforces.com.invalid/contest/12/problem/A"), null);
  assert.equal(problemFromUrl("https://www.codechef.com/"), null);
  assert.throws(() => manualProblem("", "text"));
  assert.equal(manualProblem("Two Sum", "text").slug, "manual:two sum");
});

test("coaching tasks have distinct instructions and bounded context", () => {
  const problem = manualProblem("test", "example");
  const tasks = ["explain", "review", "ask", "hint", "interview", "debrief"];
  const prompts = tasks.map((task) =>
    messagesFor({ task, problem, exchange: "a".repeat(7000), question: "q".repeat(1000) }),
  );
  assert.equal(new Set(prompts.map((p) => p[0].content)).size, tasks.length);
  const context = JSON.parse(prompts[0][1].content);
  assert.equal(context.exchange.length, 5000);
  assert.equal(context.question.length, 800);
  assert.throws(() => messagesFor({ task: "__proto__", problem }));
});

test("native NeetCode links share LeetCode progress keys", () => {
  assert.equal(neetcode.size, 250);
  for (const [id, key] of neetcode) {
    assert.equal(problemFromUrl("https://neetcode.io/problems/" + id + "/question")?.slug, key);
    assert.ok(course.has(key));
  }
});
