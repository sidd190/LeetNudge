import { mountSpoilers } from "./course.js";
import { renderMarkdown } from "./markdown.js";
export function mountInterview({ byId, getProblem, send, mode }) {
  let round;
  const phases = [
    [
      "Clarify",
      "Restate the task. What constraints or ambiguities change your approach?",
      "Give an input, expected output and one boundary case.",
    ],
    [
      "Design",
      "Walk through a baseline, then improve it. What stays true at every step?",
      "Compare runtimes and justify why a discarded candidate cannot help.",
    ],
    [
      "Implement",
      "Code in your editor. Talk through the key lines or paste them here.",
      "Check initialization, progress and termination.",
    ],
    [
      "Verify",
      "Trace a tricky case. What are the time and auxiliary space costs?",
      "Test duplicates and extreme sizes. Count stack frames and auxiliary storage.",
    ],
  ];
  const saveRound = () => chrome.storage.local.set({ round });
  function renderRound() {
    byId("subject").textContent = round?.problem.title || getProblem()?.title || "Choose a problem";
    byId("setup").hidden = !!round;
    const problem = getProblem();
    byId("start").disabled = !problem;
    byId("start").textContent = problem ? "Start interview" : "Open or paste a problem first";
    byId("round").hidden = !round || round.done;
    byId("report").hidden = !round?.done;
    renderMarkdown(byId("feedback"), round?.feedback || "");
    if (!round) return;
    const i = round.index;
    if (round.done) {
      mountSpoilers(byId("recap-notes"), round.problem.slug);
      byId("transcript").replaceChildren(
        ...phases.map(([name, , tip], n) => {
          const el = document.createElement("details");
          const heading = document.createElement("summary");
          heading.textContent = name + " · " + (round.answers[n]?.trim() ? "Answered" : "Skipped");
          const p = document.createElement("p");
          p.textContent = (round.answers[n] || "No answer") + "\n\n" + tip;
          el.append(heading, p);
          return el;
        }),
      );
      return;
    }
    byId("phase-steps").replaceChildren(
      ...phases.map(([name], n) => {
        const item = document.createElement("span");
        item.textContent = name;
        if (n === i) item.setAttribute("aria-current", "step");
        return item;
      }),
    );
    byId("phase").textContent = i + 1 + " / 4 · " + phases[i][0];
    byId("prompt").textContent = phases[i][1];
    byId("answer").value = round.answers[i] || "";
    byId("advance").textContent = i === 3 ? "Finish" : "Next phase";
    tick();
  }
  function finish() {
    round.done = true;
    round.feedback = "";
    saveRound();
    renderRound();
  }
  function tick() {
    if (!round || round.done) return;
    const seconds = Math.ceil((round.end - Date.now()) / 1000);
    if (seconds <= 0) return finish();
    byId("clock").textContent = Math.floor(seconds / 60) + ":" + String(seconds % 60).padStart(2, "0");
  }
  setInterval(tick, 1000);
  byId("start").onclick = () => {
    const selected = getProblem();
    if (!selected.description && mode.value !== "offline") {
      byId("feedback").textContent = "Add the problem statement in Practice before starting an AI round.";
      return;
    }
    round = {
      problem: selected,
      answers: [],
      index: 0,
      end: Date.now() + Number(byId("duration").value) * 60000,
    };
    saveRound();
    renderRound();
  };
  byId("answer").oninput = (event) => {
    round.answers[round.index] = event.target.value;
    saveRound();
  };
  byId("finish").onclick = finish;
  byId("advance").onclick = () => {
    if (round.index === 3) return finish();
    round.index++;
    round.feedback = "";
    saveRound();
    renderRound();
  };
  byId("reset").onclick = () => {
    round = null;
    saveRound();
    renderRound();
  };
  async function interviewAI(button, task) {
    const current = round;
    const { index, done, answers, problem } = round;
    const feedback = byId("feedback");
    if (mode.value === "offline") {
      feedback.textContent = "Select Codex or OpenAI key above to get AI feedback.";
      return;
    }
    button.disabled = true;
    feedback.textContent = "Reading your answers…";
    let result;
    try {
      result = await send({
        type: "hint",
        task,
        provider: mode.value,
        problem,
        question: done ? "Assess this round" : phases[index][1],
        exchange: phases.map(([name], i) => name + " — " + (answers[i] || "")).join("\n"),
      });
    } catch (error) {
      result = error.message;
    }
    button.disabled = false;
    if (current === round && round.index === index && round.done === done) {
      renderMarkdown(feedback, (round.feedback = result));
      saveRound();
    }
  }
  byId("probe").onclick = (event) => interviewAI(event.target, "interview");
  byId("debrief").onclick = (event) => interviewAI(event.target, "debrief");
  return {
    render: renderRound,
    restore(saved) {
      round = saved;
      renderRound();
    },
  };
}
