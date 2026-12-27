import { manualProblem, dayKey, mergeEntry, problemFromUrl, rateReview, recordAttempt } from "./practice.js";
import { getAiHint, providerOrigin, readModel } from "./coach.js";
import { serverOrigin, serverRequest } from "./remote.js";

const reminderName = "leetnudge-reminder";
const notificationId = "daily-practice";
let writes = Promise.resolve();

async function configure() {
  await chrome.sidePanel.setPanelBehavior({ openPanelOnActionClick: true });
  const { reminderHour } = await chrome.storage.local.get("reminderHour");
  await scheduleReminder(reminderHour);
}

for (const event of [chrome.runtime.onInstalled, chrome.runtime.onStartup]) {
  event.addListener(() => configure().catch(console.error));
}

async function scheduleReminder(hour) {
  await chrome.alarms.clear(reminderName);
  if (!Number.isInteger(hour) || hour < 0 || hour > 23) return;
  const next = new Date();
  next.setHours(hour, 0, 0, 0);
  if (next.getTime() <= Date.now()) next.setDate(next.getDate() + 1);
  await chrome.alarms.create(reminderName, { when: next.getTime() });
}

chrome.alarms.onAlarm.addListener(async ({ name }) => {
  if (name !== reminderName) return;
  try {
    const { reminderHour, history = {} } = await chrome.storage.local.get(["reminderHour", "history"]);
    if (!Number.isInteger(reminderHour)) return;
    await scheduleReminder(reminderHour);
    if (!Object.values(history).some((item) => item.days.includes(dayKey()))) {
      await chrome.notifications.create(notificationId, {
        type: "basic",
        iconUrl: "icon.png",
        title: "LeetNudge",
        message: "Ready for a dry run? Open a problem and pick a small example.",
      });
    }
  } catch (error) {
    console.error(error);
  }
});
chrome.notifications.onClicked.addListener((id) => {
  if (id === notificationId) void chrome.tabs.create({ url: "https://leetcode.com/problemset/" });
});

function context(input) {
  if (input?.url === "") return manualProblem(input.title, input.description);
  const problem = problemFromUrl(input?.url);
  if (!problem) throw Error("Choose a problem first.");
  return { ...problem, title: String(input.title || problem.title).slice(0, 200) };
}

// Saves stay local first; a server that is down never blocks the journal.
function sync() {
  const result = writes.then(async () => {
    const { history = {} } = await chrome.storage.local.get("history");
    const remote = await serverRequest("journal", { entries: history });
    if (!remote) return history;
    const next = { ...history };
    for (const [slug, entry] of Object.entries(remote.entries)) next[slug] = mergeEntry(next[slug], entry);
    await chrome.storage.local.set({ history: next });
    return next;
  });
  writes = result.catch(() => {});
  return result;
}

async function handle(message) {
  switch (message.type) {
    case "record": {
      const problem = context(message.problem);
      if (!problem || !["revisit", "solved"].includes(message.status) || typeof message.note !== "string") {
        throw new Error("Open a problem before logging an attempt.");
      }
      const { history = {} } = await chrome.storage.local.get("history");
      const next = recordAttempt(history, problem, message.status, message.note);
      await chrome.storage.local.set({ history: next });
      void sync().catch(console.warn);
      return next;
    }
    case "review": {
      if (typeof message.slug !== "string" || typeof message.recalled !== "boolean") {
        throw new Error("Choose a review result.");
      }
      const { history = {} } = await chrome.storage.local.get("history");
      const next = rateReview(history, message.slug, message.recalled);
      if (!next) throw new Error("This problem is not due for review.");
      await chrome.storage.local.set({ history: next });
      void sync().catch(console.warn);
      return next;
    }
    case "save-settings": {
      const model = readModel(message.model);
      if (message.apiKey && !model) throw new Error("Enter a valid OpenAI model ID.");
      const reminderHour =
        Number.isInteger(message.reminderHour) && message.reminderHour >= 0 && message.reminderHour <= 23
          ? message.reminderHour
          : null;
      await chrome.storage.session.set({
        apiKey: String(message.apiKey ?? "")
          .trim()
          .slice(0, 512),
      });
      const server = message.server ? serverOrigin(message.server) : "";
      await chrome.storage.local.set({ model, reminderHour, server });
      await scheduleReminder(reminderHour);
      return null;
    }
    case "hint": {
      const problem = { ...context(message.problem), description: message.problem.description };
      // Seeded and previously generated content comes from the server before any model is asked.
      const reusable = message.task === "trace" || (!message.note?.trim() && [undefined, "hint", "explain"].includes(message.task));
      if (reusable) {
        try {
          const found = await serverRequest("content", { ...message, task: message.task ?? "hint", problem });
          if (found) return found.content;
        } catch (error) {
          if (message.provider === "offline") throw error;
          console.warn(error);
        }
      }
      if (message.provider === "offline") throw Error("Connect a server or choose Codex or an OpenAI key.");
      if (message.provider === "codex") {
        let result;
        try {
          result = await chrome.runtime.sendNativeMessage("app.leetnudge.coach", { ...message, problem });
        } catch (error) {
          throw Error(
            error.message + " Codex helper unavailable. See Settings for installation or switch to Offline.",
          );
        }
        if (!result?.answer) throw Error(result?.error || "No reply from Codex.");
        return result.answer;
      }
      if (!(await chrome.permissions.contains({ origins: [providerOrigin] }))) {
        throw new Error("Allow OpenAI access in Settings to use AI coaching.");
      }
      const { apiKey } = await chrome.storage.session.get("apiKey");
      const { model } = await chrome.storage.local.get("model");
      return getAiHint({ ...message, problem, key: apiKey, model });
    }
    default:
      throw new Error("Unknown request.");
  }
}

chrome.runtime.onMessage.addListener((message, sender, respond) => {
  if (sender.id !== chrome.runtime.id || sender.url !== chrome.runtime.getURL("panel.html")) return false;
  const mutation = ["record", "review", "save-settings"].includes(message?.type);
  const result = message?.type === "sync" ? sync() : mutation ? writes.then(() => handle(message)) : handle(message);
  if (mutation) writes = result.catch(() => {});
  result.then(
    (value) => respond({ value }),
    (error) => respond({ error: error.message }),
  );
  return true;
});
