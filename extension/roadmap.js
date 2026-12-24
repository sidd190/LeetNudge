import { neetcode } from "./catalog.js";
import { course, sheets, mountSpoilers } from "./course.js";

export function mountRoadmap({ byId, getHistory }) {
  const native = new Map(
    [...neetcode].map(([id, slug]) => [slug, "https://neetcode.io/problems/" + id + "/question"]),
  );
  const platform = byId("platform");
  platform.onchange = () => {
    chrome.storage.local.set({ platform: platform.value });
    renderRoad();
  };
  const picker = byId("sheet");
  const search = byId("search");
  const topics = byId("topics");
  for (const [id, sheet] of Object.entries(sheets)) picker.add(new Option(sheet.name, id));
  function renderRoad() {
    const { rows, name, url } = sheets[picker.value];
    platform.parentElement.hidden = picker.value === "striver";
    const linkFor = (slug) =>
      platform.value === "native" && !platform.parentElement.hidden ? native.get(slug) : course.get(slug).url;
    const history = getHistory();
    const solved = (slug) => history[slug]?.status === "solved";
    const pending = rows.filter(([slug]) => !solved(slug));
    const count = rows.length - pending.length;
    const [next, , title] = pending[0] ?? rows[0];
    byId("sheet-source").href = url;
    byId("progress").textContent = count + " of " + rows.length + " solved";
    byId("percent").textContent = Math.round((100 * count) / rows.length) + "%";
    byId("bar").max = rows.length;
    byId("bar").value = count;
    byId("next-title").textContent = title;
    byId("next").textContent = "Open problem ↗";
    byId("next-label").textContent = name + (pending.length ? " / Next" : " / Completed");
    byId("resume").href = byId("next").href = linkFor(next);
    byId("resume").textContent = (pending.length ? "Next · " : "Practice again · ") + title + " ↗";
    const query = search.value.trim().toLowerCase();
    topics.replaceChildren();
    rows.forEach(([slug, topic, title], i) => {
      const item = course.get(slug);
      if (![title, topic, item.difficulty, slug].join(" ").toLowerCase().includes(query)) return;
      if (byId("remaining").checked && solved(slug)) return;
      const row = document.createElement("div");
      row.className = "sheet-row";
      const num = document.createElement("small");
      num.textContent = solved(slug) ? "✓" : history[slug] ? "↻" : String(i + 1).padStart(2, "0");
      num.title = solved(slug) ? "Solved" : history[slug] ? "Revisit" : "Unsolved";
      const link = document.createElement("a");
      link.href = linkFor(slug);
      link.target = "_blank";
      link.rel = "noreferrer";
      link.textContent = title;
      const peek = document.createElement("button");
      peek.textContent = "+";
      peek.setAttribute("aria-label", "Study notes for " + title);
      peek.setAttribute("aria-expanded", "false");
      const details = document.createElement("div");
      details.hidden = true;
      peek.onclick = () => {
        const open = details.hidden;
        details.replaceChildren();
        if (open) {
          const label = document.createElement("small");
          label.textContent = [topic, item.difficulty].filter(Boolean).join(" · ");
          const notes = document.createElement("div");
          mountSpoilers(notes, slug);
          details.append(label, notes);
        }
        peek.textContent = open ? "−" : "+";
        peek.setAttribute("aria-expanded", String(open));
        details.hidden = !open;
      };
      row.append(num, link, peek, details);
      topics.append(row);
    });
    if (!topics.children.length) topics.textContent = "No matches. Check the search or filter.";
  }
  picker.onchange = () => {
    chrome.storage.local.set({ sheet: picker.value });
    search.value = "";
    renderRoad();
  };
  search.oninput = byId("remaining").onchange = renderRoad;
  return renderRoad;
}
