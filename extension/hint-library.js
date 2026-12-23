export const practiceHints = new Map(Object.entries({
  "two-sum": [
    "After reading one number, what other value would make the target?",
    "Trace [4, 1, 6] with target 7. When you reach 6, what should you already know about 1?",
    "Keep a map from earlier values to their indices. Look for the complement before storing the current value. Try [3, 3] with target 6."
  ],
  "valid-parentheses": [
    "Which unmatched opening bracket is allowed to close next?",
    "Trace ([)] by keeping a list of openings you have seen. At the first closing bracket, compare it with the most recent opening.",
    "Maintain a stack of unmatched openings. A closing bracket needs a matching top. After the scan, check what remains in the stack."
  ],
  "binary-search": [
    "Compare the middle value with the target. Which side can you rule out because the array is sorted?",
    "Trace a search for 3 in [1, 2, 4, 8]. Write down the first and last candidate indices after each comparison.",
    "Choose an interval convention and keep every remaining candidate inside it. Exclude the midpoint after an unequal comparison, and check that an empty interval terminates."
  ],
  "merge-two-sorted-lists": [
    "With both inputs sorted, where could the smallest remaining value be?",
    "Trace [1, 4] and [2, 3]. Compare the first surviving item in each list and move forward only in the list you select.",
    "Track the tail of the merged list and the head of each remainder. Once a remainder is empty, the other can be linked in directly."
  ],
  "best-time-to-buy-and-sell-stock": [
    "If you sell today, what is the one piece of information you need from the earlier days?",
    "Trace [7, 1, 5, 3]. At each potential sell day, compare its price with the lowest price you have seen before it.",
    "Carry forward the cheapest earlier buy and the best profit so far. Check a falling sequence, where choosing to skip the trade matters."
  ],
  "climbing-stairs": [
    "Which two previous steps could you have come from when you arrive at the top?",
    "Draw all paths to steps 1, 2, and 3. Sort the paths to step 3 by the size of their final move.",
    "Count ways to reach each step by adding the counts from one and two steps below. Set the smallest counts first and retain just the last two."
  ],
  "contains-duplicate": [
    "When reading a value, what would let you decide immediately that this is its second appearance?",
    "Trace [3, 1, 3]. Write down which values you need to remember after each position.",
    "Check a set of earlier values before inserting each item. Compare that space cost with sorting and checking neighbors."
  ],
  "maximum-subarray": [
    "As you move right, when does carrying the previous run make a new run worse?",
    "Trace [-2, 3, -1, 5]. At each position compare starting at that value with extending the previous run.",
    "Track the best sum ending at the current position separately from the best sum anywhere. Start with a real element so an all-negative input still selects a nonempty subarray."
  ],
  "reverse-linked-list": [
    "Which link will you lose as soon as you reverse the first arrow?",
    "Sketch A → B → C. Pause before pointing A to null. Keep a reference to B.",
    "Carry the reversed prefix and the unprocessed suffix separately. After each arrow changes, advance using the saved next node."
  ],
  "longest-substring-without-repeating-characters": [
    "If the current character repeats, which starts of your window become invalid?",
    "Trace abba. On the second b, move the left edge. At the final a, should it ever move backward?",
    "Track each character’s most recent index. Keep the left edge at least one past the duplicate, then measure the valid window."
  ],
  "product-of-array-except-self": [
    "What lies on each side of the index you must omit?",
    "For [2, 3, 4, 5], write the product before each index. Repeat from the right.",
    "Store prefix products in the result, then combine each with a running suffix. Start both products at one. Try two zeros."
  ],
  "number-of-islands": [
    "How can you ensure two land cells on the same island only contribute once?",
    "Sketch a two-by-two grid with land on opposite corners. Follow horizontal and vertical moves only.",
    "Start a traversal at each unseen land cell. Mark land when discovered so multiple neighbors cannot add it twice."
  ],
  "invert-binary-tree": [
    "What happens to a node’s original left subtree in its mirror?",
    "Draw a root with only a left child. Add a right child to that child and mirror the whole tree.",
    "Exchange the two children once per visited node and process both subtrees. Empty branches need no changes."
  ],
  "valid-anagram": [
    "Which property of each letter stays the same when you reorder a word?",
    "Compare abb and aba. Both have the same distinct letters. List the counts.",
    "Build counts from one string and consume them using the other. Check for missing letters and leftovers."
  ],
  "container-with-most-water": [
    "Which side caps the water level between two lines?",
    "Start at both ends of [2, 8, 5, 6]. If you keep the two and narrow the width, can the area improve?",
    "Record the current area, then discard a shorter boundary. Every narrower container using it has the same height cap."
  ],
  "merge-intervals": [
    "Which ordering makes it safe to finish an interval and never revisit it?",
    "Sort [5,7], [1,6], [2,3] by start. Does processing the nested interval change the end?",
    "Track the furthest right end reached by overlapping intervals. Start a new group only when the next start goes beyond it."
  ]
}));
