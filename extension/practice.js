import { neetcode } from "./catalog.js";
import { course, articles } from "./course.js";

export const levels = ["Notice", "Trace", "Plan"];

const prompts = [
  "Write a tiny example by hand. What information do you wish you still had after looking at each item?",
  "Trace the simplest correct approach on that example. Mark each step that repeats work you already did.",
  "Choose what your algorithm needs to remember between steps. Describe the invariant in one sentence, then check it on the smallest input and a repeated value.",
];

export function problemFromUrl(value) {
  try {
    const url = new URL(value);
    if (url.protocol !== "https:" || url.username || url.password || url.port) return null;
    if (url.hostname === "neetcode.io") {
      const match = url.pathname.match(/^\/problems\/([a-z0-9-]+)(?:\/|$)/);
      const slug = match && neetcode.get(match[1]);
      if (!slug) return null;
      return { slug, title: course.get(slug).title, url: url.origin + "/problems/" + match[1] + "/question" };
    }
    if (url.hostname === "takeuforward.org") {
      const slug = articles.get(url.pathname.replace(/\/$/, ""));
      const item = course.get(slug);
      return item ? { slug, title: item.title, url: item.url } : null;
    }
    const routes = {
      "codeforces.com": /^\/(?:contest\/(\d+)\/problem|problemset\/problem\/(\d+))\/([A-Za-z]\d*)\/?$/,
      "atcoder.jp": /^\/contests\/[\w-]+\/tasks\/([\w-]+)\/?$/,
      "www.hackerrank.com": /^\/challenges\/([\w-]+)(?:\/problem)?\/?$/,
      "www.codechef.com": /^\/(?:[\w-]+\/)?problems\/([\w-]+)\/?$/,
      "cses.fi": /^\/problemset\/task\/(\d+)\/?$/,
    };
    if (Object.hasOwn(routes, url.hostname)) {
      const parts = url.pathname.match(routes[url.hostname]);
      if (!parts) return null;
      const id = parts.slice(1).filter(Boolean).join("-");
      return {
        slug: url.hostname + ":" + id,
        url: url.origin + url.pathname,
        title: id.replaceAll("-", " "),
      };
    }
    if (!["leetcode.com", "leetcode.cn"].includes(url.hostname)) return null;
    const match = url.pathname.match(/^\/problems\/([a-z0-9-]+)(?:\/|$)/);
    if (!match) return null;
    const slug = match[1];
    return { slug, url: url.origin + "/problems/" + slug + "/", title: slug.replaceAll("-", " ") };
  } catch {
    return null;
  }
}

export function offlineHint(level, slug = "") {
  return (course.get(slug)?.hints ?? prompts)[level] ?? "";
}

export function dayKey(date = new Date()) {
  return [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, "0"),
    String(date.getDate()).padStart(2, "0"),
  ].join("-");
}

export function streak(days, now = new Date()) {
  const recorded = new Set(days);
  const cursor = new Date(now);
  cursor.setHours(12, 0, 0, 0);
  if (!recorded.has(dayKey(cursor))) cursor.setDate(cursor.getDate() - 1);
  let count = 0;
  while (recorded.has(dayKey(cursor))) {
    count++;
    cursor.setDate(cursor.getDate() - 1);
  }
  return count;
}

export function recordAttempt(history, problem, status, note, date = new Date()) {
  const previous = history[problem.slug];
  const days = [...new Set([...(previous?.days ?? []), dayKey(date)])];
  return {
    ...history,
    [problem.slug]: {
      ...problem,
      status,
      note: note.trim().slice(0, 3000),
      days,
      updatedAt: date.toISOString(),
    },
  };
}

const reviewIntervals = [1, 3, 7, 14, 30];
const oneDay = 86_400_000;

export function reviewDueAt(item) {
  return item.status === "revisit" ? (item.review?.dueAt ?? Date.parse(item.updatedAt) + oneDay) : Infinity;
}

export function dueForReview(item, now = Date.now()) {
  return now >= reviewDueAt(item);
}

export function rateReview(history, slug, recalled, now = new Date()) {
  const item = Object.hasOwn(history, slug) ? history[slug] : undefined;
  if (!item || !dueForReview(item, now.getTime())) return null;
  const level = recalled ? Math.min((item.review?.level ?? 0) + 1, reviewIntervals.length - 1) : 0;
  const dueAt = now.getTime() + reviewIntervals[level] * oneDay;
  return {
    ...history,
    [slug]: {
      ...item,
      days: [...new Set([...item.days, dayKey(now)])],
      review: { level, dueAt },
    },
  };
}

// Two devices may hold the same problem: keep every practice day and the latest state.
export function mergeEntry(a, b) {
  if (!a) return b;
  const stamp = (e) => [Date.parse(e.updatedAt), e.review?.dueAt ?? 0];
  const [x, y] = [stamp(a), stamp(b)];
  const newer = y[0] > x[0] || (y[0] === x[0] && y[1] > x[1]) ? b : a;
  return { ...newer, days: [...new Set([...a.days, ...b.days])].sort() };
}

export function longestStreak(days) {
  let best = 0;
  let run = 0;
  let previous;
  for (const day of [...new Set(days)].sort()) {
    const at = Date.parse(day);
    run = at - previous === oneDay ? run + 1 : 1;
    previous = at;
    best = Math.max(best, run);
  }
  return best;
}

export function manualProblem(title, description) {
  title = String(title ?? "")
    .trim()
    .slice(0, 120);
  description = String(description ?? "")
    .trim()
    .slice(0, 6000);
  if (!title || !description) throw Error("Enter a title and problem statement.");
  return { slug: "manual:" + title.toLowerCase(), title, description, url: "" };
}
