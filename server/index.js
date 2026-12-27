import { readFile } from "node:fs/promises";
import pg from "pg";
import { complete, readModel } from "../extension/coach.js";
import { course } from "../extension/course.js";
import { createApp } from "./app.js";

const { DATABASE_URL, OPENAI_API_KEY, PORT = "8787", HOST = "127.0.0.1", DAILY_GENERATIONS = "200" } = process.env;
if (!DATABASE_URL) throw Error("Set DATABASE_URL to your Neon connection string (see .env.example).");
const db = new pg.Pool({ connectionString: DATABASE_URL, max: 5 });
db.on("error", console.error); // Neon drops idle connections when it suspends.

export async function seed() {
  await db.query(await readFile(new URL("schema.sql", import.meta.url), "utf8"));
  const rows = [...course].map(([slug, { title, difficulty, topic, hints, explanation }]) => ({
    slug,
    title: title ?? slug,
    difficulty,
    topic,
    hints,
    explanation,
  }));
  await db.query(
    `insert into problems select * from jsonb_populate_recordset(null::problems, $1)
     on conflict (slug) do update set title = excluded.title, difficulty = excluded.difficulty,
       topic = excluded.topic, hints = excluded.hints, explanation = excluded.explanation`,
    [JSON.stringify(rows)],
  );
  return rows.length;
}

console.log("Seeded", await seed(), "problems.");
const model = readModel(process.env.LLM_MODEL || "gpt-4.1-mini");
const llm = OPENAI_API_KEY && {
  model,
  generate: (messages, task) => complete({ key: OPENAI_API_KEY, model, messages, task }),
};
createApp({ db, llm, dailyLimit: Number(DAILY_GENERATIONS) }).listen(Number(PORT), HOST, () =>
  console.log(`LeetNudge server on http://${HOST}:${PORT}${llm ? "" : " (no model key: seeded and cached content only)"}`),
);
