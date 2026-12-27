import assert from "node:assert/strict";
import test from "node:test";
import { catalog } from "../extension/catalog.js";
import { course } from "../extension/course.js";
import { notes } from "../extension/notes.js";

test("every catalog problem has complete, specific study notes", () => {
  for (const [slug, fields] of notes) {
    assert.ok(catalog.has(slug), "unknown slug " + slug);
    assert.equal(fields.length, 4, slug);
    assert.ok(fields.every((text) => text.trim()), slug);
  }
  for (const slug of catalog.keys()) {
    const { hints, explanation } = course.get(slug);
    assert.equal(hints.length, 3, slug);
    assert.doesNotMatch(explanation, /undefined|What changes after each step/, slug);
  }
});
