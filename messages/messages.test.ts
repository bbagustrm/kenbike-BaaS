import { describe, expect, it } from "vitest";

import en from "./en.json";
import id from "./id.json";

type Tree = { [key: string]: string | Tree };

/** "Namespace.key" → message, for every leaf. */
function flatten(tree: Tree, prefix = ""): Map<string, string> {
  const out = new Map<string, string>();
  for (const [key, value] of Object.entries(tree)) {
    const path = prefix ? `${prefix}.${key}` : key;
    if (typeof value === "string") out.set(path, value);
    else for (const [k, v] of flatten(value, path)) out.set(k, v);
  }
  return out;
}

/**
 * Argument and tag names in an ICU message ({count}, <b>), which code passes by name.
 * Plural/select branch texts ("=0 {Keranjang}") are messages, not arguments.
 */
function placeholders(message: string): string[] {
  const names = new Set<string>();
  let i = 0;
  const skipSpace = () => {
    while (/\s/.test(message[i] ?? "")) i++;
  };
  const word = () => {
    skipSpace();
    const match = /^[=\w:]+/.exec(message.slice(i))?.[0] ?? "";
    i += match.length;
    skipSpace();
    return match;
  };

  function text(nested: boolean) {
    while (i < message.length) {
      const tag = /^<(\w+)>/.exec(message.slice(i));
      if (tag) {
        names.add(`<${tag[1]}>`);
        i += tag[0].length;
      } else if (message[i] === "{") {
        i++;
        argument();
      } else if (message[i] === "}" && nested) {
        return;
      } else {
        i++;
      }
    }
  }

  function argument() {
    names.add(`{${word()}}`);
    if (message[i] === ",") {
      i++;
      const type = word();
      if (message[i] === ",") i++;
      if (["plural", "select", "selectordinal"].includes(type)) {
        while (i < message.length && message[i] !== "}") {
          word(); // branch selector or offset
          if (message[i] === "{") {
            i++;
            text(true);
            i++;
          }
          skipSpace();
        }
      } else {
        while (i < message.length && message[i] !== "}") i++;
      }
    }
    i++; // closing brace
  }

  text(false);
  return [...names].sort();
}

const idMessages = flatten(id);
const enMessages = flatten(en);

describe("katalog pesan", () => {
  it("id dan en punya key yang sama", () => {
    expect([...enMessages.keys()].sort()).toEqual([...idMessages.keys()].sort());
  });

  it("tidak ada pesan kosong", () => {
    for (const [key, message] of [...idMessages, ...enMessages]) {
      expect(message.trim(), key).not.toBe("");
    }
  });

  it("argumen dan tag sama di kedua bahasa", () => {
    for (const [key, message] of idMessages) {
      expect(placeholders(enMessages.get(key) ?? ""), key).toEqual(placeholders(message));
    }
  });

  it("pembaca placeholder mengenali plural dan tag", () => {
    expect(placeholders("{count, plural, =0 {Keranjang} other {Keranjang, # barang}}")).toEqual([
      "{count}",
    ]);
    expect(placeholders("Lihat semua hasil untuk “<b>{term}</b>”")).toEqual(["<b>", "{term}"]);
  });
});
