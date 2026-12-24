import { mountTrace } from "./_trace/trace-view.js";
import { course, sheets, mountSpoilers } from "./_trace/course.js";
import { paintPond } from "./_trace/pond.js";
import { calm, night, ripples, spawn, water, wordmark } from "./scenes.js";
const { gsap, ScrollTrigger, Lenis } = window;
const get = (id) => document.getElementById(id);

gsap.registerPlugin(ScrollTrigger);
if (!calm) {
  const lenis = new Lenis({ autoRaf: true, anchors: true });
  lenis.on("scroll", ScrollTrigger.update);
}

const trace = mountTrace(get("trace-board"));
get("shuffle").onclick = () => trace.shuffle();
paintPond(document.querySelector(".pond canvas"));
const splash = ripples(get("ripples"));

// Sheets, eggs and the dive all follow one chosen problem.
const problems = get("problems");
const slugs = [...new Set(Object.values(sheets).flatMap((sheet) => sheet.rows.map(([slug]) => slug)))];
const eggs = spawn(get("spawn"), get("egg-name"), slugs, (slug) => {
  problems.value = slug;
  choose();
});
function choose() {
  const item = course.get(problems.value);
  mountSpoilers(get("clues"), problems.value);
  eggs.choose(problems.value);
  get("diving").textContent = item.title;
  ["notice", "trace", "plan"].forEach((id, i) => (get("hint-" + id).textContent = item.hints[i]));
  // Only the worked examples carry a rationale and a complexity line.
  const worked = item.explanation.split("\n\n").slice(3);
  get("hint-explain").textContent = worked[0] ?? "The explainer opens the whole approach and a dry run.";
  get("cost").textContent = worked[1] ?? "";
  for (const link of document.querySelectorAll(".solve")) link.href = item.url;
}
problems.onchange = choose;
for (const sheet of Object.values(sheets)) {
  const button = document.createElement("button");
  button.textContent = sheet.name;
  button.onclick = () => {
    const current = problems.value || "two-sum";
    for (const el of get("path").children) el.setAttribute("aria-pressed", el === button);
    problems.replaceChildren(...sheet.rows.map(([slug, , name]) => new Option(name, slug)));
    if (sheet.rows.some(([slug]) => slug === current)) problems.value = current;
    eggs.show(sheet.rows);
    choose();
  };
  get("path").append(button);
}
get("path").firstChild.click();

// Hero: Two Sum, played by hopping.
let target = 7;
const pads = get("pads");
const challenge = get("challenge");
const hop = get("hop");
const pond = document.querySelector(".pond");
let perch;
function seat(pad) {
  const p = pad.getBoundingClientRect();
  const r = pond.getBoundingClientRect();
  return { x: p.left - r.left + p.width / 2, y: p.top - r.top + p.height * 0.24 };
}
function hopTo(pad, jump = true) {
  perch = pad;
  const { x, y } = seat(pad);
  gsap.killTweensOf(hop, "x,y,scaleY");
  if (!jump || calm) return gsap.set(hop, { x, y, scaleY: 1 });
  const top = Math.min(y, gsap.getProperty(hop, "y")) - 64;
  gsap
    .timeline()
    .to(hop, { scaleY: 0.78, duration: 0.08 })
    .to(hop, { x, duration: 0.46, ease: "none" })
    .to(hop, { y: top, scaleY: 1.12, duration: 0.23, ease: "power2.out" }, "<")
    .to(hop, { y, duration: 0.23, ease: "power2.in" }, ">")
    .call(() => splash(x, y + 30, 26))
    .to(hop, { scaleY: 0.8, duration: 0.07 })
    .to(hop, { scaleY: 1, duration: 0.16 });
}

function play(numbers) {
  let first = null;
  get("again").hidden = true;
  challenge.textContent = "Two Sum　/　Pick two numbers that add to " + target;
  pads.replaceChildren(
    ...numbers.map((n, i) => {
      const pad = document.createElement("button");
      pad.textContent = n;
      pad.setAttribute("aria-pressed", "false");
      pad.onclick = () => {
        hopTo(pad);
        if (first === null || first === i) {
          first = first === i ? null : i;
          pad.setAttribute("aria-pressed", first !== null);
          challenge.textContent =
            first === null ? "Pick two numbers that add to " + target : n + " + ? = " + target;
        } else if (numbers[first] + n === target) {
          pad.setAttribute("aria-pressed", "true");
          challenge.textContent = "Solved!　Indices [" + [first, i].sort().join(", ") + "]";
          for (const el of pads.children) el.disabled = true;
          get("again").hidden = false;
        } else {
          challenge.textContent =
            numbers[first] + " + " + n + " = " + (numbers[first] + n) + "　/　Try again for " + target;
        }
      };
      return pad;
    }),
  );
  hopTo(pads.firstChild, false);
}
play([4, 1, 8, 6, 9]);
new ResizeObserver(() => hopTo(perch, false)).observe(pads);
get("again").onclick = () => {
  const pool = [1, 2, 3, 4, 5, 6, 7, 8, 9];
  const numbers = Array.from({ length: 5 }, () => pool.splice(Math.floor(Math.random() * pool.length), 1)[0]);
  const start = Math.floor(Math.random() * 5);
  target = numbers[start] + numbers[(start + 2) % 5];
  play(numbers);
};

// Interview: the heron asks one question per phase.
const nod = night(get("night"));
for (const [phase, question] of [
  ["Clarify", "Can the same array index appear twice in your answer?"],
  ["Design", "Which information would save you a second scan?"],
  ["Implement", "Show the order of your lookup and update operations."],
  ["Verify", "Try [3, 3] with a target of 6. Which two indices do you return?"],
]) {
  const button = document.createElement("button");
  button.textContent = phase;
  button.onclick = () => {
    for (const el of get("phases").children) el.setAttribute("aria-pressed", el === button);
    get("question").textContent = question;
    nod();
  };
  get("phases").append(button);
}
get("phases").firstChild.click();

water(document.querySelector(".water"));
wordmark(get("wordmark"));

if (!calm) {
  // The frog leaves its pad as the water arrives and is picked up by the scene below.
  gsap.to(hop, {
    yPercent: 260,
    rotation: 140,
    autoAlpha: 0,
    ease: "power1.in",
    scrollTrigger: { trigger: ".water", start: "top 78%", end: "top 40%", scrub: true },
  });
  for (const el of document.querySelectorAll(".depth > div"))
    gsap.from(el.children, {
      y: 36,
      autoAlpha: 0,
      stagger: 0.08,
      duration: 0.7,
      ease: "power3.out",
      scrollTrigger: { trigger: el, start: "top 82%", toggleActions: "play none none reverse" },
    });
  const names = document.querySelector(".roll div");
  names.append(names.firstElementChild.cloneNode(true));
  const count = names.children.length - 1;
  const roll = gsap.timeline({
    repeat: -1,
    scrollTrigger: { trigger: ".roll", toggleActions: "play pause resume pause" },
  });
  for (let i = 1; i <= count; i++)
    roll.to(names, { yPercent: (-100 * i) / (count + 1), duration: 0.55, ease: "back.out(1.4)" }, "+=1.3");
}
