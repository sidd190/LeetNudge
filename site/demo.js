import { mountTrace } from "./_trace/trace-view.js";

const trace = mountTrace(document.getElementById("trace-board"));
document.querySelector("#shuffle").onclick = () => trace.shuffle();
import { practiceHints } from "./_trace/hint-library.js";

const problems = document.querySelector("#problems");
for (const slug of practiceHints.keys()) problems.add(new Option(slug.replaceAll("-"," "), slug));
function choose(index = 0) {
  document.querySelector("#clue").textContent = practiceHints.get(problems.value)[index];
  document.querySelector("#solve").href = "https://leetcode.com/problems/" + problems.value + "/";
  [...document.querySelector("#stages").children].forEach((el,i)=>el.setAttribute("aria-pressed",i===index));
}
["Notice","Trace","Plan"].forEach((name,index)=>{
  const button = document.createElement("button");
  button.textContent = name;
  button.onclick = () => choose(index);
  document.querySelector("#stages").append(button);
});
problems.onchange = ()=>choose();
choose();

if (window.gsap && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
  gsap.from(".lab-shell", {y:40,rotation:2, duration:.75,ease:"expo.out"});
  gsap.from('[data-trace="values"] span', {y:24, stagger:.06, duration:.6, ease:"back.out(2)"});
}
