import { labs, makeTrace } from "./trace.js";

export function mountTrace(root, initialLab = "lookup", onComplete = () => {}) {
  const get = (part) => root.querySelector(`[data-trace="${part}"]`);
  const select = get("select");
  const choices = get("choices");
  const feedback = get("feedback");
  const question = get("question");
  const next = get("next");
  let session;
  let lab;
  let seed = 0;
  let cursor;
  let settled;
  let wrong;
  let finished;

  for (const [key, info] of Object.entries(labs)) select.add(new Option(info.title, key));

  function putFeedback(message, outcome = "") {
    feedback.dataset.outcome = outcome;
    feedback.textContent = message;
  }

  function render() {
    const step = session.steps[cursor];
    get("progress").textContent = `Step ${cursor + 1}`;
    get("target").textContent = session.target === undefined ? "" : `Target ${session.target}`;
    get("memory").textContent = `${session.memoryLabel}: ${step.memory}`;
    get("values").replaceChildren(...session.values.map((value, index) => {
      const cell = document.createElement("span");
      const active = step.index === index;
      cell.dataset.index = index;
      cell.style.setProperty("--level", Number.isFinite(value) ? value / Math.max(...session.values) : .3);
      cell.textContent = String(value);
      cell.classList.toggle("active", active);
      cell.classList.toggle("outside", index < step.lo || index > step.hi);
      cell.classList.toggle("matched", settled && step.pair?.includes(index));
      if (active) cell.setAttribute("aria-label", `Current value ${value}`);
      return cell;
    }));
    question.textContent = step.question;
    for (const button of choices.children) {
      button.setAttribute("aria-disabled", String(settled));
    }
    next.hidden = !settled;
    next.textContent = cursor === session.steps.length - 1 ? "Show takeaway" : "Next step";
  }

  function reset(nextLab) {
    lab = nextLab;
    select.value = lab;
    session = makeTrace(lab, seed);
    cursor = 0;
    wrong = 0;
    settled = false;
    finished = false;
    get("intro").textContent = labs[lab].introduction;
    putFeedback("");
    choices.replaceChildren(...session.choices.map(({ id, label }) => {
      const button = document.createElement("button");
      button.type = "button";
      button.textContent = label;
      button.addEventListener("click", () => {
        if (settled || finished) return;
        const step = session.steps[cursor];
        if (id !== step.answer) {
          wrong++;
          putFeedback(step.retry, "retry");
          return;
        }
        settled = true;
        putFeedback(step.explanation, "correct");
        render();
        next.focus();
      });
      return button;
    }));
    render();
  }

  next.addEventListener("click", () => {
    if (finished) {
      seed++;
      reset(lab);
      choices.firstElementChild.focus();
      return;
    }

    if (cursor === session.steps.length - 1) {
      finished = true;
      question.textContent = "Takeaway";
      putFeedback(session.result, "correct");
      get("progress").textContent = "Complete";
      next.textContent = "New example";
      onComplete({ lab, mistakes: wrong, steps: session.steps.length });
      return;
    }

    cursor++;
    settled = false;
    putFeedback("");
    render();
    choices.firstElementChild.focus();
  });

  select.addEventListener("change", () => reset(select.value));
  reset(initialLab);
  return { shuffle() { seed++; reset(lab); }, open(nextLab) { if (nextLab !== lab) reset(nextLab); } };
}
