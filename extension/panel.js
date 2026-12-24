import { paintPond } from "./pond.js";
paintPond(document.querySelector("canvas"));
import { course, mountSpoilers, sheets } from "./course.js";
import { mountInterview } from "./interview.js";
import { mountRoadmap } from "./roadmap.js";
import { manualProblem, dueForReview, offlineHint, problemFromUrl, reviewDueAt, streak } from "./practice.js";
import { providerOrigin, readModel } from "./coach.js";
import { labs } from "./trace.js";
import { mountTrace } from "./trace-view.js";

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
const trace = mountTrace(byId("trace-board"));
const labByProblem = new Map(Object.entries(labs).map(([key, info]) => [info.problem, key]));
const drafts = new Map();
let problem = null;
let history = {};
let requestId = 0;
let tabRefresh = 0;
let maxLevel = 0;
let exchange = "";
let activeTab;

let replyId = 0;
function resetReply() {
  replyId++;
  byId("reply").hidden = true;
  byId("ask").hidden = true;
  document.querySelectorAll("[data-task],#ask button").forEach((el) => (el.disabled = false));
  exchange = "";
}
const description = byId("description");
const renderRoad = mountRoadmap({ byId, getHistory: () => history });
const interview = mountInterview({
  byId,
  getProblem: () => problem && { ...problem, description: description.value },
  send,
  mode,
});
byId("install").textContent = "npm run coach:install -- " + chrome.runtime.id;

for (let hour = 0; hour < 24; hour++) {
  const label = new Date(2000, 0, 1, hour).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
  reminder.add(new Option(label, String(hour)));
}

function status(message) {
  byId("status").textContent = message;
}

async function send(message) {
  if (message.type === "hint" && !message.problem.description.trim() && !course.has(message.problem.slug)) {
    throw Error("Add the statement under Problem statement in Practice so your coach has the full prompt.");
  }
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

  byId("sharing").hidden = !["practice", "interview"].includes(view) || mode.value === "offline";
  window.scrollTo(0, 0);
  if (view === "interview") interview.render();
  if (view === "roadmap") renderRoad();
  if (view === "journal") renderJournal();
}

document.querySelectorAll("[data-view]").forEach((button) => {
  button.addEventListener("click", () => showView(button.dataset.view));
});

byId("open-warmup").addEventListener("click", () => showView("lab"));
byId("open-problem-trace").addEventListener("click", () => {
  trace.open(labByProblem.get(problem.slug));
  showView("lab");
});

const reviewDate = new Intl.DateTimeFormat(undefined, { dateStyle: "medium" });

function renderJournal() {
  renderTrail();
  const entries = Object.values(history).sort(
    (first, second) =>
      Number(dueForReview(second)) - Number(dueForReview(first)) ||
      second.updatedAt.localeCompare(first.updatedAt),
  );
  const days = entries.flatMap((item) => item.days);
  const daysInARow = streak(days);
  byId("stats").textContent = entries.length
    ? `${daysInARow}-day streak · ${entries.filter((item) => item.status === "solved").length} solved · ${entries.filter((item) => dueForReview(item)).length} due for review`
    : "Log a problem from Practice to start your journal.";
  byId("entries").replaceChildren(
    ...entries.map((item) => {
      const entry = document.createElement("li");
      const link = document.createElement("a");
      if (item.url) link.href = item.url;
      else {
        link.href = "#practice";
        link.onclick = (event) => {
          event.preventDefault();
          selectProblem(manualProblem(item.title, item.description));
          showView("practice");
        };
      }
      link.target = "_blank";
      link.rel = "noreferrer";
      link.textContent = item.title;
      const info = document.createElement("p");
      const due = dueForReview(item);
      info.textContent =
        item.status === "solved"
          ? "Solved"
          : due
            ? "Due for review"
            : `Next review: ${reviewDate.format(reviewDueAt(item))}`;
      entry.append(link, info);
      if (due) {
        const recall = document.createElement("details");
        const prompt = document.createElement("summary");
        prompt.textContent = "Recall the approach, then check";
        recall.append(prompt);
        const note = document.createElement("p");
        note.textContent = item.note || "Open the problem if you need the prompt.";
        recall.append(note);
        const buttons = document.createElement("div");
        buttons.className = "actions";
        for (const [recalled, label] of [
          [false, "Try again tomorrow"],
          [true, "I recalled it"],
        ]) {
          const button = document.createElement("button");
          button.type = "button";
          button.textContent = label;
          button.addEventListener("click", async () => {
            try {
              history = await send({ type: "review", slug: item.slug, recalled });
              renderJournal();
              status("Review scheduled.");
            } catch (error) {
              status(error.message);
            }
          });
          buttons.append(button);
        }
        recall.append(buttons);
        entry.append(recall);
      } else if (item.note) {
        const note = document.createElement("p");
        note.textContent = item.note;
        const saved = document.createElement("details");
        const label = document.createElement("summary");
        label.textContent = "Saved attempt";
        saved.append(label, note);
        entry.append(saved);
      }
      if (course.has(item.slug)) {
        const notes = document.createElement("details");
        const label = document.createElement("summary");
        label.textContent = "Study notes";
        const body = document.createElement("div");
        notes.ontoggle = () => {
          if (notes.open) mountSpoilers(body, item.slug);
          else body.replaceChildren();
        };
        notes.append(label, body);
        entry.append(notes);
      }
      return entry;
    }),
  );
}

function updateHintButtons(selected = -1, pending = false) {
  byId("step").textContent = selected < 0 ? "0 / 3" : selected + 1 + " / 3";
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
  const sameTab = activeTab === tab?.id;
  activeTab = tab?.id;
  if (sameTab && problem?.url === "") return;
  if (sameTab && !problem && !next) return;
  if (!sameTab || next?.url !== problem?.url) selectProblem(next ? { ...next, tabId: tab.id } : null);
  if (!next) return;
  const target = problem;
  if (!target) return;
  const data = await readDescription(target);
  if (refreshId !== tabRefresh || problem !== target || !data) return;
  if (data.title && !target.url.includes("leetcode.")) {
    target.title = course.get(target.slug)?.title ?? data.title;
    byId("problem-title").textContent = target.title;
    interview.render();
  }
  if (!description.value) description.value = data.text;
  byId("context").open = !description.value && mode.value !== "offline";
}

function selectProblem(next) {
  if (problem)
    drafts.set(problem.slug, {
      note: attempt.value === history[problem.slug]?.note ? "" : attempt.value,
      text: description.value,
    });
  problem = next;
  mountSpoilers(byId("notes"), problem?.slug);
  description.value = problem?.description || drafts.get(problem?.slug)?.text || "";
  byId("context").open = false;
  byId("source").textContent = problem
    ? [
        problem.url ? new URL(problem.url).hostname.replace("www.", "") : "Pasted problem",
        course.get(problem.slug)?.difficulty,
      ]
        .filter(Boolean)
        .join(" · ")
    : "PRACTICE";
  byId("paste").textContent = problem?.url === "" ? "Use active tab" : "+ Paste problem";
  byId("custom").hidden = true;
  byId("ask").hidden = true;
  byId("question").value = "";
  resetReply();
  interview.render();
  byId("no-problem").hidden = Boolean(problem);
  byId("open-warmup").hidden = Boolean(problem);
  byId("open-problem-trace").hidden = !labByProblem.has(problem?.slug);
  byId("problem-work").hidden = !problem;
  byId("problem-title").textContent =
    course.get(problem?.slug)?.title ?? problem?.title ?? "Pick up your sheet";
  attempt.value = drafts.get(problem?.slug)?.note ?? "";
  byId("previous").hidden = !history[problem?.slug]?.note || !!attempt.value;
  byId("conceal").hidden = true;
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
      func: (url) => {
        const target = new URL(url);
        if (location.origin !== target.origin) return "";
        if (
          location.pathname !== target.pathname.slice(0, -1) &&
          !location.pathname.startsWith(target.pathname)
        )
          return "";
        const node = document.querySelector(
          '[data-track-load="description_content"], [data-cy="question-content"], .problem-statement, #task-statement .lang-en, #task-statement, .challenge-body-html, #problem-statement, .content.md',
        );
        const heading = document.querySelector(".problem-statement .title, .challenge-view h1, .h2, h1");
        return {
          text: node?.innerText.slice(0, 6000) ?? "",
          title: heading?.innerText.slice(0, 150) || document.title.slice(0, 150),
        };
      },
    });
    return result?.result ?? "";
  } catch {
    return "";
  }
}

attempt.oninput = () => {
  byId("previous").hidden = !!attempt.value || !history[problem?.slug]?.note;
};
byId("previous").onclick = () => {
  attempt.value = history[problem.slug]?.note ?? "";
  byId("previous").hidden = true;
};
byId("conceal").onclick = () => {
  requestId++;
  resetReply();
  mountSpoilers(byId("notes"), problem.slug);
  maxLevel = 0;
  updateHintButtons();
  hint.textContent = "Choose Notice for the first hint.";
  byId("conceal").hidden = true;
};
for (const button of hintButtons) {
  button.addEventListener("click", async () => {
    if (!problem || button.disabled) return;
    byId("conceal").hidden = false;
    const level = Number(button.dataset.level);
    const current = ++requestId;
    const target = problem;
    try {
      if (mode.value !== "offline") {
        const note = attempt.value;
        updateHintButtons(level, true);
        hint.textContent = "Reading your attempt…";
        const statement = description.value;
        if (current !== requestId) return;
        const text = await send({
          type: "hint",
          provider: mode.value,
          problem: { ...target, description: statement },
          level,
          note,
        });
        if (current !== requestId) return;
        hint.textContent = text;
        exchange = (exchange + "\nHint: " + text).slice(-5000);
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
  byId("sharing").hidden = mode.value === "offline";
  if (problem && mode.value !== "offline" && !description.value) byId("context").open = true;
  resetReply();
  chrome.storage.local.set({ provider: mode.value });
});

for (const button of statusButtons) {
  button.addEventListener("click", async () => {
    if (!problem) return;
    statusButtons.forEach((item) => {
      item.disabled = true;
    });
    const slug = problem.slug;
    try {
      history = await send({
        type: "record",
        problem: { ...problem, description: description.value },
        status: button.dataset.record,
        note: attempt.value || history[slug]?.note || "",
      });
      if (problem?.slug === slug)
        status(
          button.dataset.record === "solved" ? "Solved attempt saved." : "Saved for review in 24 hours.",
        );
    } catch (error) {
      status(error.message);
    } finally {
      statusButtons.forEach((item) => {
        item.disabled = false;
      });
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
  const local = await chrome.storage.local.get([
    "history",
    "model",
    "reminderHour",
    "provider",
    "round",
    "sheet",
    "platform",
  ]);
  const session = await chrome.storage.session.get("apiKey");
  interview.restore(local.round);
  mode.value = local.provider || "offline";
  byId("sharing").hidden = mode.value === "offline";
  if (local.platform === "native") byId("platform").value = "native";
  if (Object.hasOwn(sheets, local.sheet)) byId("sheet").value = local.sheet;
  history = local.history ?? {};
  renderTrail();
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
  if (
    area === "local" &&
    changes.sheet &&
    byId("sheet").value !== changes.sheet.newValue &&
    Object.hasOwn(sheets, changes.sheet.newValue)
  ) {
    byId("sheet").value = changes.sheet.newValue;
    renderRoad();
  }
  if (area === "local" && changes.platform && byId("platform").value !== changes.platform.newValue) {
    byId("platform").value = changes.platform.newValue === "native" ? "native" : "lc";
    renderRoad();
  }
  if (area === "local" && changes.history) {
    history = changes.history.newValue ?? {};
    renderJournal();
  }
});

load().catch((error) => status(error.message));

function renderTrail() {
  renderRoad();
  const due = Object.values(history).filter((item) => dueForReview(item)).length;
  const journal = document.querySelector("[data-view=journal]");
  journal.title = due + " due";
  journal.classList.toggle("due", due > 0);
}

byId("open-road").onclick = () => showView("roadmap");
byId("paste").onclick = () => {
  if (problem?.url === "") {
    selectProblem(null);
    activeTab = null;
    updateContext();
    return;
  }
  const form = byId("custom");
  form.hidden = !form.hidden;
  if (!form.hidden) byId("title").focus();
};
byId("custom").onsubmit = (event) => {
  event.preventDefault();
  try {
    selectProblem(manualProblem(byId("title").value, byId("statement").value));
    event.target.reset();
  } catch (error) {
    status(error.message);
  }
};

async function respond(task) {
  const reply = byId("reply");
  reply.hidden = false;
  byId("conceal").hidden = false;
  const entry = course.get(problem.slug);
  if (mode.value === "offline") {
    if (task === "explain" && entry) {
      const headings = ["Pattern", "Dry run", "Approach", "Why it works", "Complexity"];
      reply.replaceChildren(
        ...entry.explanation.split("\n\n").map((text, i) => {
          const block = document.createElement("div");
          const label = document.createElement("small");
          label.textContent = headings[i];
          block.append(label, text);
          return block;
        }),
      );
    } else {
      reply.textContent =
        "Choose Codex or OpenAI key above for personalized coaching. Settings has setup instructions.";
    }
    return;
  }
  if (task === "review" && !attempt.value.trim()) {
    reply.textContent = "Add your code or idea in Your attempt first.";
    return;
  }
  const question = task === "ask" ? byId("question").value : "";
  const current = ++replyId;
  const buttons = document.querySelectorAll("[data-task],#ask button");
  buttons.forEach((el) => (el.disabled = true));
  reply.textContent = "Thinking through your approach…";
  try {
    const answer = await send({
      type: "hint",
      provider: mode.value,
      task,
      question,
      exchange,
      note: attempt.value,
      problem: { ...problem, description: description.value },
    });
    if (current !== replyId) return;
    reply.textContent = answer;
    exchange = (exchange + "\n" + question + "\n" + answer).slice(-5000);
    if (task === "ask") byId("question").value = "";
  } catch (error) {
    if (current === replyId) reply.textContent = error.message;
  } finally {
    if (current === replyId) buttons.forEach((el) => (el.disabled = false));
  }
}
document.querySelectorAll("[data-task]").forEach((button) => {
  button.onclick = () => {
    const task = button.dataset.task;
    byId("ask").hidden = task !== "ask" || mode.value === "offline";
    if (byId("ask").hidden) respond(task);
    else byId("question").focus();
  };
});
byId("ask").onsubmit = (event) => {
  event.preventDefault();
  if (byId("question").value.trim()) respond("ask");
};
