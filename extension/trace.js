export const labs = {
  lookup: { title: "Complement lookup", introduction: "Find the first pair that adds to the target.", problem: "two-sum" },
  stack: { title: "Bracket stack", introduction: "Predict how the stack handles each incoming bracket.", problem: "valid-parentheses" },
  search: { title: "Binary search", introduction: "Track the active interval until it contains the target or runs out.", problem: "binary-search" }
};

const choice = (id, label) => ({ id, label });

function lookup(seed) {
  const target = 8 + seed % 7;
  const first = 1 + seed % 4;
  const complement = target - first;
  const values = seed % 2 ? [first, target + 2, complement, target - 1] : [first, complement, target + 2, 1];
  const choices = [choice("save", "Store value"), choice("found", "Report a pair")];
  const seen = new Map();
  const steps = [];

  for (const [index, value] of values.entries()) {
    const needed = target - value;
    const prior = seen.get(needed);
    const pair = prior === undefined ? [] : [prior, index];
    steps.push({
      index,
      memory: [...seen.keys()].join(", ") || "empty",
      question: `You read ${value}. What is the next action?`,
      answer: pair.length ? "found" : "save",
      explanation: pair.length
        ? `${needed} is already stored from index ${prior}. Together they make ${target}.`
        : `${needed} is absent. Store ${value} so a later value can match it.`,
      retry: "Look for the complement in the values already stored.",
      pair
    });
    if (pair.length) break;
    seen.set(value, index);
  }

  return { values, target, choices, steps, memoryLabel: "Seen", result: "Check the complement before inserting the current value." };
}

function stack(seed) {
  const pairs = ["()", "[]", "{}"];
  const outer = pairs[seed % 3];
  const inner = pairs[(seed + 1) % 3];
  const valid = seed % 2 === 0;
  const values = [outer[0], inner[0], valid ? inner[1] : outer[1], valid ? outer[1] : inner[1]];
  const choices = [choice("push", "Push"), choice("pop", "Pop"), choice("reject", "Reject")];
  const opening = [];
  const steps = [];

  for (const [index, current] of values.entries()) {
    const previous = opening.at(-1);
    const memory = opening.join("  ") || "empty";
    const pair = pairs.find(([left]) => left === current);
    const matching = previous && pairs.find(([left]) => left === previous)[1] === current;
    const answer = pair ? "push" : matching ? "pop" : "reject";
    const explanation = pair
      ? `${current} is an opening bracket. It is now the most recent unmatched bracket.`
      : matching ? `${current} closes ${previous}, the top of the stack.`
        : `${current} cannot close ${previous}, the top of the stack.`;
    steps.push({ index, memory, question: `You read ${current}. How does the stack change?`, answer, explanation, retry: "An opening bracket is pushed. A closing bracket must match the top." });
    if (answer === "reject") break;
    if (answer === "push") opening.push(current);
    else opening.pop();
  }

  return { values, choices, steps, memoryLabel: "Stack · top at right", result: valid ? "The stack is empty. Every opening bracket found its match." : "The sequence fails at the first unmatched closing bracket." };
}

function search(seed) {
  const offset = seed % 9;
  const values = [1, 4, 7, 10, 13, 16, 19].map((number) => number + offset);
  const target = (seed % 2 ? 12 : 16) + offset;
  const choices = [choice("left", "Look left"), choice("found", "Found it"), choice("right", "Look right")];
  const steps = [];
  let lo = 0;
  let hi = values.length - 1;

  while (lo <= hi) {
    const index = Math.floor((lo + hi) / 2);
    const mid = values[index];
    const answer = mid === target ? "found" : target < mid ? "left" : "right";
    const explanation = answer === "found" ? `${mid} equals ${target}. The target is at index ${index}.`
      : answer === "left" ? `${target} is smaller than ${mid}. Keep the values left of the midpoint.`
        : `${target} is greater than ${mid}. Keep the values right of the midpoint.`;
    steps.push({ index, lo, hi, memory: `${lo} through ${hi}`, question: `The midpoint is ${mid}. Where is ${target}?`, answer, explanation, retry: "Compare the target with the midpoint. The values are sorted." });
    if (answer === "found") break;
    if (answer === "left") hi = index - 1;
    else lo = index + 1;
  }

  return { values, target, choices, steps, memoryLabel: "Candidate indices", result: lo > hi ? "The candidate interval is empty. The target is absent." : "The midpoint matched. Each earlier comparison cut the active interval." };
}

const generate = { lookup, stack, search };

export function makeTrace(lab, seed = 0) {
  if (!Object.hasOwn(generate, lab)) throw new Error("Unknown trace lab.");
  const validSeed = Number.isSafeInteger(seed) && seed >= 0 ? seed : 0;
  return generate[lab](validSeed);
}
