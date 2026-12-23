import { dueForReview, offlineHint, problemFromUrl, streak } from "./practice.js";
import { providerOrigin, readModel } from "./coach.js";

const byId = (id) => document.getElementById(id);
const attempt = byId("attempt");
const hint = byId("hint");
const mode = byId("mode");
const settingsForm = byId("settings-form");
const reminder = byId("reminder");
const apiKey = byId("api-key");
const model = byId("model");
const hintButtons = [...document.querySelectorAll("[data-level]")];
const statusButtons = [...document.querySelectorAll("[data-record]")];
const drafts = new Map();
let problem = null;
let history = {};
let requestId = 0;
let tabRefresh = 0;
let maxLevel = 0;

for (let hour = 0; hour < 24; hour++) {
  const label = new Date(2000, 0, 1, hour).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
  reminder.add(new Option(label, String(hour)));
}

function status(message) {
  byId("status").textContent = message;
}

async function send(message) {
  const result = await chrome.runtime.sendMessage(message);
  if (result.error) throw new Error(result.error);
  return result.value;
}

function showView(view) {
  for (const button of document.querySelectorAll("[data-view]")) {
    byId(button.dataset.view).hidden = button.dataset.view !== view;
    if (button.dataset.view === view) button.setAttribute("aria-current", "page");
    else button.removeAttribute("aria-current");
  }
  status("");
  if (view === "journal") renderJournal();
}

document.querySelectorAll("[data-view]").forEach((button) => {
  button.addEventListener("click", () => showView(button.dataset.view));
});

function renderJournal() {
  const entries = Object.values(history).sort((first, second) => second.updatedAt.localeCompare(first.updatedAt));
  const days = entries.flatMap((item) => item.days);
  const daysInARow = streak(days);
  byId("stats").textContent = entries.length
    ? `${daysInARow}-day streak · ${entries.filter((item) => item.status === "solved").length} solved · ${entries.filter((item) => dueForReview(item)).length} due for review`
    : "Log a problem from Practice to start your journal.";
  byId("entries").replaceChildren(...entries.map((item) => {
    const entry = document.createElement("li");
    const link = document.createElement("a");
    link.href = item.url;
    link.target = "_blank";
    link.rel = "noreferrer";
    link.textContent = item.title;
    const info = document.createElement("p");
    info.textContent = item.status === "solved" ? "Solved" : dueForReview(item) ? "Due for review" : "Revisit later";
    entry.append(link, info);
    if (item.note) {
      const note = document.createElement("p");
      note.textContent = item.note;
      entry.append(note);
    }
    return entry;
  }));
}

function updateHintButtons(selected = -1, pending = false) {
  hintButtons.forEach((button, index) => {
    button.disabled = index > maxLevel || pending;
    button.setAttribute("aria-pressed", String(index === selected));
  });
}

async function refreshProblem() {
  const refreshId = ++tabRefresh;
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (refreshId !== tabRefresh) return;
  const next = problemFromUrl(tab?.url);
  if ((!next && !problem) || (next?.url === problem?.url && tab?.id === problem?.tabId)) return;
  if (problem) drafts.set(problem.slug, attempt.value);
  problem = next ? { ...next, tabId: tab.id } : null;
  byId("no-problem").hidden = Boolean(problem);
  byId("problem-work").hidden = !problem;
  byId("problem-title").textContent = problem?.title ?? "Open a problem";
  attempt.value = problem ? drafts.get(problem.slug) ?? history[problem.slug]?.note ?? "" : "";
  maxLevel = 0;
  requestId++;
  hint.textContent = "Choose Notice for the first hint.";
  updateHintButtons();
  status("");
}

async function readDescription(currentProblem) {
  try {
    const [result] = await chrome.scripting.executeScript({
      target: { tabId: currentProblem.tabId },
      args: [currentProblem.url],
      func(url) {
        const target = new URL(url);
        if (location.origin !== target.origin) return "";
        if (location.pathname !== target.pathname.slice(0, -1) && !location.pathname.startsWith(target.pathname)) return "";
        const description = document.querySelector('[data-track-load="description_content"], [data-cy="question-content"]');
        return description?.innerText.slice(0, 6000) ?? "";
      }
    });
    return result?.result ?? "";
  } catch {
    return "";
  }
}

for (const button of hintButtons) {
  button.addEventListener("click", async () => {
    if (!problem || button.disabled) return;
    const level = Number(button.dataset.level);
    const current = ++requestId;
    const target = problem;
    try {
      if (mode.value === "ai") {
        const note = attempt.value;
        updateHintButtons(level, true);
        hint.textContent = "Reading your attempt…";
        const description = await readDescription(target);
        if (current !== requestId) return;
        const text = await send({ type: "hint", problem: { ...target, description }, level, note });
        if (current !== requestId) return;
        hint.textContent = text;
      } else {
        hint.textContent = offlineHint(level, target.slug);
      }
      maxLevel = Math.min(hintButtons.length - 1, Math.max(maxLevel, level + 1));
    } catch (error) {
      if (current === requestId) hint.textContent = error.message;
    } finally {
      if (current === requestId) updateHintButtons(level);
    }
  });
}

mode.addEventListener("change", () => {
  requestId++;
  updateHintButtons();
  hint.textContent = "Choose a hint.";
  byId("sharing").hidden = mode.value !== "ai";
});

for (const button of statusButtons) {
  button.addEventListener("click", async () => {
    if (!problem) return;
    statusButtons.forEach((item) => { item.disabled = true; });
    const url = problem.url;
    try {
      history = await send({ type: "record", url, status: button.dataset.record, note: attempt.value });
      if (problem?.url === url) status(button.dataset.record === "solved" ? "Solved attempt saved." : "Saved for review in 24 hours.");
    } catch (error) {
      status(error.message);
    } finally {
      statusButtons.forEach((item) => { item.disabled = false; });
    }
  });
}

async function saveSettings(value) {
  const hour = reminder.value === "" ? null : Number(reminder.value);
  await send({ type: "save-settings", apiKey: value, model: model.value.trim(), reminderHour: hour });
}

settingsForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  const key = apiKey.value.trim();
  try {
    if (key && !readModel(model.value)) throw new Error("Enter a valid model ID.");
    if (key && !(await chrome.permissions.request({ origins: [providerOrigin] }))) {
      throw new Error("Allow OpenAI access or clear the key.");
    }
    await saveSettings(key);
    status(key ? "Settings saved. OpenAI is available for this browser session." : "Settings saved.");
  } catch (error) {
    status(error.message);
  }
});

byId("clear-key").addEventListener("click", async () => {
  apiKey.value = "";
  try {
    await saveSettings("");
    await chrome.permissions.remove({ origins: [providerOrigin] });
    status("Key cleared.");
  } catch (error) {
    status(error.message);
  }
});

async function load() {
  const local = await chrome.storage.local.get(["history", "model", "reminderHour"]);
  const session = await chrome.storage.session.get("apiKey");
  history = local.history ?? {};
  model.value = local.model || model.value;
  reminder.value = local.reminderHour ?? "";
  apiKey.value = session.apiKey ?? "";
  await refreshProblem();
}

function updateContext() {
  refreshProblem().catch((error) => status(error.message));
}

chrome.tabs.onActivated.addListener(updateContext);
chrome.tabs.onUpdated.addListener((_id, change, tab) => {
  if (tab.active && (change.url || change.status === "complete")) updateContext();
});
chrome.storage.onChanged.addListener((changes, area) => {
  if (area === "local" && changes.history) {
    history = changes.history.newValue ?? {};
    renderJournal();
  }
});

load().catch((error) => status(error.message));
