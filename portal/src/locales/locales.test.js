import { describe, it, expect } from "vitest";
import en from "./en.json";
import lv from "./lv.json";
import ru from "./ru.json";

// Every language must define exactly the keys English does. A key missing from lv or ru
// silently shows English (or the raw key) to those users, and a key present only there
// is dead text; neither is noticed until someone switches language and reads the page.
function keysOf(tree, prefix = "") {
  return Object.entries(tree).flatMap(([key, value]) =>
    value !== null && typeof value === "object" && !Array.isArray(value)
      ? keysOf(value, `${prefix}${key}.`)
      : [`${prefix}${key}`]
  );
}

function leaves(tree, prefix = "") {
  return Object.entries(tree).flatMap(([key, value]) =>
    value !== null && typeof value === "object" && !Array.isArray(value)
      ? leaves(value, `${prefix}${key}.`)
      : [[`${prefix}${key}`, value]]
  );
}

const english = keysOf(en).sort();

describe.each([
  ["lv", lv],
  ["ru", ru],
])("%s locale", (_name, tree) => {
  it("has exactly the keys English has", () => {
    const own = keysOf(tree).sort();
    expect(english.filter((k) => !own.includes(k)), "missing").toEqual([]);
    expect(own.filter((k) => !english.includes(k)), "unexpected").toEqual([]);
  });

  it("keeps the {placeholders} of every message", () => {
    const placeholders = (text) => (typeof text === "string" ? (text.match(/\{\w+\}/g) ?? []).sort() : []);
    const reference = Object.fromEntries(leaves(en));
    const mismatched = leaves(tree)
      .filter(([key, value]) => key in reference && placeholders(value).join() !== placeholders(reference[key]).join())
      .map(([key]) => key);
    expect(mismatched).toEqual([]);
  });

  // A few texts are empty on purpose (to switch off one of lx-ui's Latvian defaults),
  // and they are empty in English too; any other empty message is a forgotten translation.
  it("is empty only where English is empty", () => {
    const isEmpty = ([, value]) => typeof value === "string" && value.trim() === "";
    const emptyEnglish = leaves(en).filter(isEmpty).map(([key]) => key);
    const empty = leaves(tree).filter(isEmpty).map(([key]) => key);
    expect(empty.sort()).toEqual(emptyEnglish.sort());
  });
});
