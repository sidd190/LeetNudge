import assert from "node:assert/strict";
import test from "node:test";
import { renderMarkdown } from "../extension/markdown.js";

const doc = {
  createElement: (tag) => ({
    tag,
    textContent: "",
    children: [],
    append(...nodes) {
      this.children.push(...nodes);
    },
  }),
};
const flat = (node) =>
  typeof node === "string"
    ? node
    : `<${node.tag}>${node.textContent}${node.children.map(flat).join("")}</${node.tag}>`;

test("renders coach replies as blocks and keeps markup inert", () => {
  let out;
  renderMarkdown(
    { replaceChildren: (...nodes) => (out = nodes.map(flat).join("")) },
    "## Idea\nUse **a map** for `x`\n<img src=x>\n\n1. one\n2. two\n- dot\n```js\n**raw**\n```",
    doc,
  );
  assert.equal(
    out,
    "<h3>Idea</h3><p>Use <strong>a map</strong> for <code>x</code>\n<img src=x></p>" +
      "<ol><li>one</li><li>two</li></ol><ul><li>dot</li></ul><pre>**raw**\n</pre>",
  );
});
