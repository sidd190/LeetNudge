// Steps through a parsed trace. Every string comes from a model, so only text nodes are written.
export function showTrace(root, trace) {
  const make = (tag, text, className) => {
    const el = document.createElement(tag);
    if (text !== undefined) el.textContent = text;
    if (className) el.className = className;
    return el;
  };
  let cursor = 0;
  const count = make("small");
  const line = make("pre");
  const note = make("p");
  const state = make("div");
  const back = make("button", "‹ Back");
  const next = make("button", "Next ›");
  back.type = next.type = "button";
  const controls = make("div", undefined, "row");
  controls.append(back, count, next);
  note.setAttribute("aria-live", "polite");

  function render() {
    const step = trace.steps[cursor];
    const last = cursor === trace.steps.length - 1;
    count.textContent = `Step ${cursor + 1} of ${trace.steps.length}`;
    line.textContent = step.line;
    line.hidden = !step.line;
    note.textContent = last && trace.result ? `${step.note}\nResult: ${trace.result}` : step.note;
    state.replaceChildren(
      ...step.arrays.map((array) => {
        const cells = make("div", undefined, "cells");
        cells.append(
          ...array.values.map((value, i) => make("span", value, array.active.includes(i) ? "active" : "")),
        );
        if (!array.values.length) cells.append(make("em", "empty"));
        const block = make("div");
        block.append(make("small", array.name), cells);
        return block;
      }),
    );
    if (step.vars.length) {
      const vars = make("dl");
      for (const [name, value] of step.vars) vars.append(make("dt", name), make("dd", value));
      state.append(vars);
    }
    back.disabled = !cursor;
    next.disabled = last;
  }
  back.onclick = () => {
    cursor--;
    render();
  };
  next.onclick = () => {
    cursor++;
    render();
  };
  root.replaceChildren(
    make("h2", trace.title),
    make("p", "Input: " + trace.input),
    line,
    state,
    note,
    controls,
    make("p", "AI walkthrough, not a real execution. Check it against your own run.", "caveat"),
  );
  render();
}
