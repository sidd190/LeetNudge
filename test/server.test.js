import assert from "node:assert/strict";
import test from "node:test";
import { readFile } from "node:fs/promises";
import pg from "pg";
import { createApp } from "../server/app.js";

const url = process.env.TEST_DATABASE_URL;

test("server answers from the database before the model and syncs a journal", { skip: !url }, async (t) => {
  const db = new pg.Pool({ connectionString: url });
  await db.query("drop table if exists journal, users, llm_cache, problems");
  await db.query(await readFile("server/schema.sql", "utf8"));
  await db.query(
    "insert into problems values ('two-sum', 'Two Sum', 'Easy', 'Arrays', '[\"a\",\"b\",\"c\"]', 'why')",
  );
  let calls = 0;
  const llm = { model: "fake", generate: async (_m, task) => (calls++, task === "trace" ? "junk" : "generated") };
  const server = createApp({ db, llm, dailyLimit: 1 }).listen(0, "127.0.0.1");
  t.after(async () => {
    server.close();
    await db.end();
  });
  await new Promise((done) => server.once("listening", done));
  const post = async (path, body, token = "a".repeat(64)) => {
    const response = await fetch(`http://127.0.0.1:${server.address().port}/${path}`, {
      method: "POST",
      headers: { Authorization: "Bearer " + token },
      body: JSON.stringify(body),
    });
    return [response.status, await response.json()];
  };
  const hint = (slug, level = 1) => post("content", { task: "hint", level, problem: { slug } });

  assert.deepEqual(await hint("two-sum"), [200, { content: "b", source: "seed" }]);
  assert.equal(calls, 0);
  assert.equal((await post("content", { task: "trace", problem: { slug: "two-sum" } }))[0], 502);
  assert.equal((await hint("unseen"))[1].source, "model"); // the bad trace was not stored
  assert.deepEqual(await hint("unseen"), [200, { content: "generated", source: "cache" }]);
  assert.equal(calls, 2);
  assert.equal((await hint("another"))[0], 429);
  assert.equal((await post("content", { task: "review", problem: { slug: "x" } }))[0], 400);
  assert.equal((await post("content", {}, "nope"))[0], 401);

  const entry = { slug: "two-sum", days: ["2027-01-01"], updatedAt: "2027-01-01T00:00:00Z", note: "n" };
  await post("journal", { entries: { "two-sum": entry } });
  const later = { ...entry, days: ["2027-01-02"], updatedAt: "2027-01-02T00:00:00Z" };
  const [, synced] = await post("journal", { entries: { "two-sum": later } });
  assert.deepEqual(synced.entries["two-sum"].days, ["2027-01-01", "2027-01-02"]);
  assert.deepEqual((await post("journal", { entries: {} }, "b".repeat(64)))[1].entries, {});
});
