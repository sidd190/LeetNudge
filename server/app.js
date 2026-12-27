import { createHash } from "node:crypto";
import { createServer } from "node:http";
import { messagesFor, parseTrace } from "../extension/coach.js";
import { mergeEntry } from "../extension/practice.js";

const sha = (value) => createHash("sha256").update(value).digest("hex");
const fail = (status, message) => Object.assign(Error(message), { status });
// Only content that is the same for every learner is generated here and shared.
const shared = ["hint", "explain", "trace"];

async function content(db, llm, dailyLimit, body) {
  if (!shared.includes(body?.task) || typeof body.problem?.slug !== "string") throw fail(400, "Unknown request.");
  const { task, problem } = body;
  const level = [0, 1, 2].includes(body.level) ? body.level : 0;
  if (task !== "trace") {
    const { rows } = await db.query("select hints, explanation from problems where slug = $1", [problem.slug]);
    if (rows[0]) return { content: task === "hint" ? rows[0].hints[level] : rows[0].explanation, source: "seed" };
  }
  // A trace may follow the learner's own program; it then shares a row only with identical input.
  const messages = messagesFor({
    problem,
    task,
    level,
    note: task === "trace" ? body.note : "",
    question: task === "trace" ? body.question : "",
  });
  const key = sha(JSON.stringify([problem.slug, messages]));
  const hit = await db.query("select content from llm_cache where key = $1", [key]);
  if (hit.rows[0]) return { content: hit.rows[0].content, source: "cache" };
  if (!llm) throw fail(503, "This server has no model key.");
  const used = await db.query("select count(*)::int as n from llm_cache where created_at > now() - interval '1 day'");
  if (used.rows[0].n >= dailyLimit) throw fail(429, "The server reached its daily generation limit.");
  const answer = await llm.generate(messages, task);
  if (task === "trace") {
    // never store a trace the panel cannot draw
    try {
      parseTrace(answer);
    } catch (error) {
      throw fail(502, error.message);
    }
  }
  await db.query(
    "insert into llm_cache (key, slug, content, model) values ($1, $2, $3, $4) on conflict (key) do nothing",
    [key, problem.slug.slice(0, 200), answer, llm.model],
  );
  return { content: answer, source: "model" };
}

async function journal(db, token, body) {
  const entries = Object.entries(body?.entries ?? {});
  if (entries.length > 2000) throw fail(400, "Too many journal entries.");
  const user = sha(token);
  await db.query("insert into users (id) values ($1) on conflict do nothing", [user]);
  const load = async () => {
    const { rows } = await db.query("select slug, entry from journal where user_id = $1", [user]);
    return Object.fromEntries(rows.map((row) => [row.slug, row.entry]));
  };
  const stored = await load();
  for (const [slug, entry] of entries) {
    if (entry?.slug !== slug || !Array.isArray(entry.days) || Number.isNaN(Date.parse(entry.updatedAt)))
      throw fail(400, "Invalid journal entry.");
    const merged = mergeEntry(stored[slug], entry);
    // shortcut: one round trip per changed entry, batch with unnest() if first syncs feel slow.
    if (JSON.stringify(merged) !== JSON.stringify(stored[slug]))
      await db.query(
        "insert into journal (user_id, slug, entry) values ($1, $2, $3) on conflict (user_id, slug) do update set entry = $3",
        [user, slug, JSON.stringify(merged)],
      );
  }
  return { entries: await load() };
}

export function createApp({ db, llm, dailyLimit = 200 }) {
  return createServer(async (request, response) => {
    const reply = (status, value) => {
      response.writeHead(status, { "Content-Type": "application/json" });
      response.end(JSON.stringify(value));
    };
    try {
      const token = request.headers.authorization?.match(/^Bearer ([a-f0-9]{64})$/)?.[1];
      if (request.method !== "POST" || !["/content", "/journal"].includes(request.url)) throw fail(404, "Not found.");
      if (!token) throw fail(401, "Missing install token.");
      let size = 0;
      const chunks = [];
      for await (const chunk of request) {
        if ((size += chunk.length) > 2_000_000) throw fail(413, "Request too large.");
        chunks.push(chunk);
      }
      let body;
      try {
        body = JSON.parse(Buffer.concat(chunks));
      } catch {
        throw fail(400, "Send JSON.");
      }
      reply(
        200,
        request.url === "/journal" ? await journal(db, token, body) : await content(db, llm, dailyLimit, body),
      );
    } catch (error) {
      if (!error.status) console.error(error);
      reply(error.status ?? 500, { error: error.status ? error.message : "The server failed. Check its log." });
    }
  });
}
