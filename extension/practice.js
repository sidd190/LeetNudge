import { practiceHints } from "./hint-library.js";

export const levels = ["Notice", "Trace", "Plan"];

const prompts = [
  "Write a tiny example by hand. What information do you wish you still had after looking at each item?",
  "Trace the simplest correct approach on that example. Mark each step that repeats work you already did.",
  "Choose what your algorithm needs to remember between steps. Describe the invariant in one sentence, then check it on the smallest input and a repeated value."
];

export function problemFromUrl(value) {
  try {
    const url = new URL(value);
    if (!["https://leetcode.com", "https://leetcode.cn"].includes(url.origin) || url.username || url.password) return null;
    const match = url.pathname.match(/^\/problems\/([a-z0-9-]+)(?:\/|$)/);
    if (!match) return null;
    const slug = match[1];
    return { slug, url: url.origin + "/problems/" + slug + "/", title: slug.replaceAll("-", " ") };
  } catch {
    return null;
  }
}

export function offlineHint(level, slug = "") {
  return (practiceHints.get(slug) ?? prompts)[level] ?? "";
}

export function dayKey(date = new Date()) {
  return [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, "0"),
    String(date.getDate()).padStart(2, "0")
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
    [problem.slug]: { ...problem, status, note: note.trim().slice(0, 3000), days, updatedAt: date.toISOString() }
  };
}

const reviewIntervals = [1, 3, 7, 14, 30];
const oneDay = 86_400_000;

export function reviewDueAt(item) {
  return item.status === "revisit"
    ? item.review?.dueAt ?? Date.parse(item.updatedAt) + oneDay
    : Infinity;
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
      review: { level, dueAt }
    }
  };
}
