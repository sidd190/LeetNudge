// Renders the markdown subset coaches reply with. Text nodes only: model output is untrusted.
export function renderMarkdown(root, text, doc = document) {
  const make = (tag, content) => {
    const el = doc.createElement(tag);
    if (content !== undefined) el.textContent = content;
    return el;
  };
  const inline = (el, line) => {
    el.append(
      ...line
        .split(/(`[^`]+`|\*\*[^*]+\*\*)/)
        .filter(Boolean)
        .map((part) => {
          if (part.length > 2 && part.startsWith("`") && part.endsWith("`"))
            return make("code", part.slice(1, -1));
          if (part.length > 4 && part.startsWith("**") && part.endsWith("**"))
            return make("strong", part.slice(2, -2));
          return part;
        }),
    );
    return el;
  };
  const blocks = [];
  let list, paragraph, code;
  for (const line of String(text).split("\n")) {
    if (line.trim().startsWith("```")) {
      if (code) code = undefined;
      else blocks.push((code = make("pre", "")));
      list = paragraph = undefined;
      continue;
    }
    if (code) {
      code.textContent += line + "\n";
      continue;
    }
    const heading = line.match(/^#{1,6}\s+(.*)/);
    const item = line.match(/^\s*(?:[-*]|(\d+)[.)])\s+(.*)/);
    if (heading) {
      blocks.push(inline(make("h3"), heading[1]));
      list = paragraph = undefined;
    } else if (item) {
      const tag = item[1] ? "ol" : "ul";
      if (list?.tag !== tag) {
        list = { tag, el: make(tag) };
        if (item[1]) list.el.start = Number(item[1]);
        blocks.push(list.el);
      }
      list.el.append(inline(make("li"), item[2]));
      paragraph = undefined;
    } else if (!line.trim()) {
      list = paragraph = undefined;
    } else {
      list = undefined;
      if (paragraph) paragraph.append("\n");
      else blocks.push((paragraph = make("p")));
      inline(paragraph, line);
    }
  }
  root.replaceChildren(...blocks);
}
