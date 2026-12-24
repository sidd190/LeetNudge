import { practiceHints } from "./hint-library.js";

// Each exercise pairs a trace with the reason the approach works.
export const modules = [
  [
    "Arrays & hashing",
    "Which earlier values or counts would save a second scan?",
    [
      [
        "contains-duplicate",
        "Easy",
        "O(n) expected · O(n) space",
        "A set represents the entire prefix. A hit proves two distinct positions contain the same value.",
      ],
      [
        "valid-anagram",
        "Easy",
        "O(n) · O(k) symbols",
        "Increment counts for one string and decrement for the other. Zero balances mean every character appears equally often.",
      ],
      [
        "two-sum",
        "Easy",
        "O(n) expected · O(n) space",
        "Each earlier index is available exactly when its partner arrives. Checking first prevents pairing an element with itself.",
      ],
      [
        "product-of-array-except-self",
        "Medium",
        "O(n) · O(1) extra beyond output",
        "Left and right products partition all other indices. Their product excludes exactly the current index and handles zero without division.",
      ],
    ],
  ],
  [
    "Two pointers",
    "Which endpoint can you eliminate without losing a better answer?",
    [
      [
        "valid-palindrome",
        "Easy",
        "O(n) · O(1) space",
        "After skipping punctuation, unequal outer characters disprove symmetry. Equal ones leave a smaller equivalent problem.",
        "Trace A,b,a! from both ends. Which symbols should you skip?",
        "Move two indices inward, ignoring non-alphanumerics and comparing lowercase characters.",
      ],
      [
        "container-with-most-water",
        "Medium",
        "O(n) · O(1) space",
        "Keeping the shorter wall while reducing width can only lower the area bound. Discard that wall after measuring.",
      ],
      [
        "3sum",
        "Medium",
        "O(n²) · sorting space plus output",
        "For a fixed first value the remaining sum increases with the left pointer and decreases as the right retreats.",
        "Sort [-1,0,1,2,-1,-4]. Fix -1. How can you avoid reporting a triple twice?",
        "Sort, fix each distinct first value, then scan the suffix from both ends. Skip repeated partners after a match.",
      ],
    ],
  ],
  [
    "Sliding windows",
    "What makes a contiguous range invalid, and when can its left edge move?",
    [
      [
        "best-time-to-buy-and-sell-stock",
        "Easy",
        "O(n) · O(1) space",
        "For each sale day the cheapest earlier price dominates every other purchase. Keep zero as the option to skip trading.",
      ],
      [
        "longest-substring-without-repeating-characters",
        "Medium",
        "O(n) expected · O(k) symbols",
        "Use last-seen indices. The left boundary never moves backward, so an old repeat outside the current window cannot shorten it.",
      ],
      [
        "minimum-size-subarray-sum",
        "Medium",
        "O(n) · O(1) space",
        "Positivity ensures removing a prefix only lowers the sum. Both boundaries move forward at most n times.",
        "For target 7, trace [2,3,1,2,4,3]. Can a valid window shrink twice?",
        "Extend the right side. While the sum meets the target, record length and remove the left value. Return zero if none qualify.",
      ],
    ],
  ],
  [
    "Stacks",
    "What unfinished work must be resolved in reverse order?",
    [
      [
        "valid-parentheses",
        "Easy",
        "O(n) · O(n) space",
        "Nested pairs must close from inside out. The top is the only pending opening that can legally match.",
      ],
      [
        "daily-temperatures",
        "Medium",
        "O(n) · O(n) space",
        "An unresolved day has seen no warmer day yet. Each index enters and leaves the stack at most once.",
        "Trace [70,68,68,72]. Which days does 72 resolve?",
        "Keep indices in non-increasing temperature order. Pop strictly cooler days and write their distance to today. Push today.",
      ],
      [
        "evaluate-reverse-polish-notation",
        "Medium",
        "O(n) · O(n) space",
        "Each completed subexpression compresses to one value. The most recent two results are the operands of the next operator.",
        "Trace 5 2 - 3 *. Which popped value is the divisor in a division?",
        "Push numbers. For an operator pop right, then left, and push the result. Truncate division toward zero.",
      ],
    ],
  ],
  [
    "Binary search",
    "What ordered property rules out half the candidates?",
    [
      [
        "binary-search",
        "Easy",
        "O(log n) · O(1) space",
        "Ordering makes the discarded half impossible. Strictly reducing the remaining interval guarantees termination.",
      ],
      [
        "find-minimum-in-rotated-sorted-array",
        "Medium",
        "O(log n) · O(1) space",
        "With distinct values, a midpoint larger than the right endpoint must precede the rotation break.",
        "Compare the middle and last values of [4,5,1,2,3]. Can the middle itself be the minimum?",
        "If middle exceeds right, move left past middle. Otherwise retain middle as the new right. Stop when bounds meet.",
      ],
      [
        "koko-eating-bananas",
        "Medium",
        "O(n log M) · O(1) space",
        "For maximum pile M, speeds range from 1 to M. Feasible speeds form a suffix because higher speed never increases hours.",
        "With [3,6,7,11] and 8 hours, compare speeds 3 and 4. Round each pile separately.",
        "Search for the first speed whose sum of rounded-up pile times fits. Keep a feasible midpoint as the upper bound.",
      ],
    ],
  ],
  [
    "Linked lists",
    "Which reference would be lost when you reconnect this node?",
    [
      [
        "reverse-linked-list",
        "Easy",
        "O(n) · O(1) space",
        "The reversed prefix and untouched suffix partition the list. Saving the successor keeps both parts reachable.",
      ],
      [
        "merge-two-sorted-lists",
        "Easy",
        "O(n + m) · O(1) extra iteratively",
        "The smaller current head is the smallest remaining node overall. Appending the remaining tail preserves order.",
      ],
      [
        "linked-list-cycle",
        "Easy",
        "O(n) · O(1) space",
        "Inside a loop the faster pointer gains one position per step modulo the loop length. Without a loop it reaches null.",
        "Draw A → B → C → B. Compare positions after each move.",
        "Advance one pointer by one and another by two. Check node identity after moving and guard both fast links.",
      ],
    ],
  ],
  [
    "Trees",
    "What fact can each child return to its parent?",
    [
      [
        "invert-binary-tree",
        "Easy",
        "O(n) · O(h) recursion",
        "Swapping at every node reverses every left/right choice on every root-to-leaf path.",
      ],
      [
        "maximum-depth-of-binary-tree",
        "Easy",
        "O(n) · O(h) recursion",
        "A longest descending path chooses exactly one child. The current node adds one to the longer child path.",
        "Label empty children 0. Work upward through a three-node chain.",
        "Return zero for null, otherwise one plus the larger child depth.",
      ],
      [
        "binary-tree-level-order-traversal",
        "Medium",
        "O(n) · O(w) maximum width",
        "FIFO order puts children behind all remaining parents. A fixed batch size keeps the next depth separate.",
        "Queue root 1 with children 2 and 3. When should the first output row end?",
        "Snapshot the queue length before each level. Remove that many nodes, collecting values and enqueuing children.",
      ],
    ],
  ],
  [
    "Heaps",
    "Which extreme element matters when a new candidate arrives?",
    [
      [
        "kth-largest-element-in-a-stream",
        "Easy",
        "O(log k) per addition · O(k) space",
        "Once k larger values exist, a smaller discarded value can never enter the top k later.",
        "For k = 2 insert 4, 1, 5, 5. Which value leaves after each overflow?",
        "Maintain a min-heap of at most k largest values. After insertion evict the minimum on overflow. Return the root when full.",
      ],
      [
        "last-stone-weight",
        "Easy",
        "O(n log n) · O(n) space",
        "A max-heap restores access to the two largest stones after every replacement.",
        "Smash [2,7,4,1]. Where should the leftover 3 go?",
        "Pop two maxima, insert a positive difference, and repeat until at most one remains. An empty heap means zero.",
      ],
      [
        "kth-largest-element-in-an-array",
        "Medium",
        "O(n log(k+1)) · O(k) space",
        "The minimum of the k largest entries has exactly the desired rank counting duplicates.",
        "For k = 3 scan [2,5,1,5,4]. Keep only three numbers at a time.",
        "Push each value into a min-heap, popping once if size exceeds k. Read the root at the end.",
      ],
    ],
  ],
  [
    "Intervals & greedy",
    "What choice preserves the most room for later intervals?",
    [
      [
        "merge-intervals",
        "Medium",
        "O(n log n) · O(n) output and sorting",
        "Sorted starts mean a gap cannot be bridged by a later interval. Only the final merged interval can still change.",
      ],
      [
        "non-overlapping-intervals",
        "Medium",
        "O(n log n) · sorting space",
        "Replacing the first chosen interval by the earliest finisher leaves at least as much space for all later choices.",
        "Compare [1,5] against [1,2] and [2,3]. Which finish helps most?",
        "Sort by end. Keep intervals starting at or after the last kept end. Count discarded intervals.",
      ],
      [
        "jump-game",
        "Medium",
        "O(n) · O(1) space",
        "Every index up to the current frontier is reachable because jumps can be shortened. A gap cannot be crossed later.",
        "Trace the furthest reachable index on [3,2,1,0,4].",
        "Scan reachable positions, extending the frontier with index plus jump length. Stop at a gap or once the end is covered.",
      ],
    ],
  ],
  [
    "Graphs",
    "What counts as a neighbor, and when is a node already discovered?",
    [
      [
        "number-of-islands",
        "Medium",
        "O(rows × cols) time and worst-case space",
        "Flooding consumes exactly one connected component. Each remaining unvisited land cell starts a different island.",
      ],
      [
        "rotting-oranges",
        "Medium",
        "O(rows × cols) time and space",
        "Simultaneous sources spread along shortest paths. The last reachable fresh orange determines the elapsed minutes.",
        "Trace [2,1,1,1,2]. Which cells change at minute one?",
        "Queue all rotten cells at time zero. Mark fresh neighbors rotten on enqueue with time plus one. Check for unreachable fresh cells.",
      ],
      [
        "course-schedule",
        "Medium",
        "O(V + E) time and space",
        "Removing a prerequisite-free course cannot violate dependencies. A nonempty remainder with no available vertex contains a cycle.",
        "Draw 0 → 1 → 2 → 1. Which courses ever have zero prerequisites?",
        "Track indegrees and queue zero-degree courses. Decrement dependents when removing a course. Compare total removals to V.",
      ],
    ],
  ],
  [
    "Backtracking",
    "Which choices remain legal, and what must you undo?",
    [
      [
        "subsets",
        "Medium",
        "O(n·2ⁿ) with output · O(n) stack",
        "Every subset has a unique include/exclude decision sequence. Copy the path before later mutations.",
        "Draw both choices for 1 and 2 in [1,2]. Where is the empty set?",
        "Recurse on the next index once without the current item and once with it. Restore the path after exploring.",
      ],
      [
        "permutations",
        "Medium",
        "O(n·n!) with output · O(n) auxiliary",
        "Each ordered prefix determines the remaining unused choices. Restoring state lets siblings reuse them.",
        "Fix 2 first in [1,2,3]. What must be restored before starting with 3?",
        "Choose each unused index, mark it, recurse and unmark it. Copy full paths.",
      ],
      [
        "combination-sum",
        "Medium",
        "Exponential search · O(target / minimum) depth",
        "Nondecreasing candidate indices prevent duplicate orderings. Positive values ensure the remaining target shrinks.",
        "For [2,3,6] targeting 6, compare taking 2 again with advancing to 3.",
        "Track the remaining target and first allowed index. Recurse from the chosen index to allow reuse. Stop at zero or overshoot.",
      ],
    ],
  ],
  [
    "Dynamic programming",
    "What smaller answer is enough to build the next one?",
    [
      [
        "climbing-stairs",
        "Easy",
        "O(n) · O(1) rolling space",
        "A final step of one or two splits all paths into disjoint groups. Add their counts.",
      ],
      [
        "maximum-subarray",
        "Medium",
        "O(n) · O(1) space",
        "A negative prefix can only hurt a future sum. Track the best ending here separately from the best seen anywhere.",
      ],
      [
        "house-robber",
        "Medium",
        "O(n) · O(1) rolling space",
        "An optimal prefix either skips its last house or takes it and excludes its neighbor. Both branches leave optimal smaller prefixes.",
        "Trace [2,7,9,3,1]. At 9 compare skipping it with adding it to the best before 7.",
        "Keep two previous prefix optima. Update with the larger of the last optimum and current money plus the older optimum.",
      ],
      [
        "coin-change",
        "Medium",
        "O(amount × coins) · O(amount) space",
        "Removing the last coin from an optimal combination must leave an optimal smaller combination.",
        "For [1,3,4] targeting 6, compare greedy 4 with two 3s.",
        "Set cost of zero to zero and others to infinity. For each amount try each affordable final coin, adding one to the smaller cost. Report unreachable states.",
      ],
    ],
  ],
];

export const course = new Map();
for (const [topic, cue, rows] of modules) {
  for (const [slug, difficulty, cost, why, trace, plan] of rows) {
    const hints = practiceHints.get(slug) ?? [cue, trace, plan];
    course.set(slug, {
      topic,
      difficulty,
      hints,
      explanation: [topic, hints[1], hints[2], why, cost].join("\n\n"),
    });
  }
}

import { catalog, sheets } from "./catalog.js";
export { sheets };
export const articles = new Map();
for (const [slug, [title, difficulty, concept, example, plan, article]] of catalog) {
  const worked = course.get(slug);
  const trace = "Try " + example + ". What changes after each step?";
  const hints = worked?.hints ?? ["Think about " + concept.toLowerCase() + ".", trace, plan];
  const url = article || "https://leetcode.com/problems/" + slug + "/";
  if (article) articles.set(new URL(article).pathname, slug);
  course.set(slug, {
    ...worked,
    title,
    difficulty,
    concept,
    example,
    plan,
    url,
    hints,
    explanation: worked?.explanation ?? [concept, trace, plan].join("\n\n"),
  });
}

// Concealed text is absent from the accessibility tree and DOM until requested.
export function mountSpoilers(root, slug) {
  root.replaceChildren();
  const item = course.get(slug);
  root.hidden = !item?.concept;
  if (root.hidden) return;
  for (const [label, text] of [
    ["What to know", item.concept],
    ["Test case", item.example],
    ["Key idea", item.plan],
  ]) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "spoiler";
    const name = document.createElement("span");
    name.textContent = label;
    const value = document.createElement("span");
    function toggle(open) {
      button.setAttribute("aria-expanded", String(open));
      value.textContent = open ? text : "Reveal";
    }
    toggle(false);
    button.onclick = () => toggle(button.getAttribute("aria-expanded") !== "true");
    button.append(name, value);
    root.append(button);
  }
}
