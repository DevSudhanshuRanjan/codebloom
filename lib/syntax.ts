import core from "highlight.js/lib/core";
import bash from "highlight.js/lib/languages/bash";
import c from "highlight.js/lib/languages/c";
import cpp from "highlight.js/lib/languages/cpp";
import csharp from "highlight.js/lib/languages/csharp";
import css from "highlight.js/lib/languages/css";
import dart from "highlight.js/lib/languages/dart";
import diff from "highlight.js/lib/languages/diff";
import go from "highlight.js/lib/languages/go";
import graphql from "highlight.js/lib/languages/graphql";
import java from "highlight.js/lib/languages/java";
import javascript from "highlight.js/lib/languages/javascript";
import json from "highlight.js/lib/languages/json";
import kotlin from "highlight.js/lib/languages/kotlin";
import lua from "highlight.js/lib/languages/lua";
import markdown from "highlight.js/lib/languages/markdown";
import objectivec from "highlight.js/lib/languages/objectivec";
import php from "highlight.js/lib/languages/php";
import python from "highlight.js/lib/languages/python";
import r from "highlight.js/lib/languages/r";
import ruby from "highlight.js/lib/languages/ruby";
import rust from "highlight.js/lib/languages/rust";
import scss from "highlight.js/lib/languages/scss";
import sql from "highlight.js/lib/languages/sql";
import swift from "highlight.js/lib/languages/swift";
import typescript from "highlight.js/lib/languages/typescript";
import xml from "highlight.js/lib/languages/xml";
import yaml from "highlight.js/lib/languages/yaml";

const highlighter = core.newInstance();
const grammars = {
  bash, c, cpp, csharp, css, dart, diff, go, graphql, java, javascript, json,
  kotlin, lua, markdown, objectivec, php, python, r, ruby, rust, scss, sql,
  swift, typescript, xml, yaml,
};
for (const [id, grammar] of Object.entries(grammars)) {
  highlighter.registerLanguage(id, grammar);
}

export const languages = [
  ...Object.keys(grammars).map((id) => ({
    id,
    name: id === "xml" ? "XML" : id === "php" ? "PHP" : highlighter.getLanguage(id)?.name ?? id,
  })),
  { id: "html", name: "HTML" },
  { id: "plaintext", name: "Plain text" },
].sort((a, b) => a.name.localeCompare(b.name, "en"));

// Short snippets often score equally in several grammars. Resolve distinctive
// constructs first, then use relevance scores for the less obvious cases.
const signatures: [keyof typeof grammars | "html", RegExp][] = [
  ["bash", /^#!.*\b(?:ba|z|da)?sh\b|^(?:echo\b|export \w+=|sudo |npm |git )/m],
  ["python", /^#!.*\bpython\d?\b/],
  ["diff", /^(?:diff --git |@@ [-+]\d)/m],
  ["php", /<\?php\b/i],
  ["xml", /^<(?:\?xml|svg\b)/i],
  ["html", /^<(?:!--|!doctype html|[a-z][\w-]*[\s/>])/i],
  ["json", /^\[?\s*\{\s*"(?:[^"\\]|\\.)*"\s*:/],
  ["graphql", /^(?:query|mutation|subscription|fragment)\s+\w+[^{]*\{/],
  ["sql", /^(?:select\b|insert\s+into|update\s+\w+\s+set|delete\s+from|(?:create|alter|drop)\s+(?:table|index|view))\b/im],
  ["objectivec", /^#import\s|@(?:implementation|interface)\b|\bNSLog\(/m],
  ["rust", /\b(?:fn\s+\w+|let mut|use std::|println!|impl\s+\w+)/],
  ["cpp", /\b(?:std::|using namespace std|(?:cout|cin)\s*[<>]{2})|#include\s*<(?:iostream|vector|string|bits\/stdc\+\+\.h)>/],
  ["c", /^#\s*(?:include|define)\b|\b(?:int main|printf|scanf)\s*\(/m],
  ["csharp", /\b(?:using System|namespace\s+\w+|Console\.Write|static void Main\b)/],
  ["kotlin", /\bfun\s+\w+\s*\(|^import kotlin\./m],
  ["java", /\b(?:System\.out\.|static void main|import java\.|public (?:final )?class )/],
  ["dart", /\bvoid main\s*\(|^import ["'](?:dart|package):/m],
  ["go", /^(?:package main\b|func main\(\)|import "fmt"|func \w+\(\w+ \w+)|\bfmt\.Print|\s:=\s/m],
  ["swift", /^(?:import (?:Foundation|SwiftUI|UIKit)|func \w+\s*\()|\b(?:let|var) \w+[^\n]*\n\s*print\(/m],
  ["ruby", /^[ \t]*(?:puts\b|require ["']|def \w+[^:\n]*\n[\s\S]*\bend\b)/m],
  ["lua", /^[ \t]*local\s+\w+|\bfunction\s+\w+\(.*\)[\s\S]*\bend\s*$/m],
  ["python", /^[ \t]*(?:(?:async +)?(?:def|class|for|if|while|with) +[^{}\n]*:|from [\w.]+ import |import [\w., ]*\w$|(?:print|input|range)\s*\()/m],
  ["typescript", /\b(?:type\s+\w+(?:<[^>]+>)?\s*=|interface\s+\w+|(?:let|const|var)\s+\w+\s*:|function\s+\w+<)/],
  ["typescript", /(?:[,(;]\s*\w+\??|\)|class \w+\s*\{\s*\w+)\s*:\s*(?:[A-Z]\w*|string|number|boolean|any|unknown|void)\b(?![.(])/],
  ["javascript", /\b(?:console\.\w+|document\.\w+|function\s*\w*\s*\(|(?:const|let|var)\s+|(?:import|export)\s+.*\bfrom\s*["']|export default\b)|=>/],
  ["scss", /^\s*\$[\w-]+\s*:|@(?:mixin|include)\b/m],
  ["css", /^(?:@(?:media|keyframes|font-face)\b|[^{}\n]+\{\s*[\w-]+\s*:)/m],
  ["r", /\b\w+\s*<-/],
  ["yaml", /^(?:---\s*\n)?[\w-]+:\s.*\n\s*[\w-]+:/],
  ["markdown", /^#{1,6} .+\n/],
];

export function detectLanguage(code: string): string {
  const sample = code.slice(0, 4096).trim();
  if (!sample) return "plaintext";
  const match = signatures.find(([, pattern]) => pattern.test(sample));
  if (match) return match[0];
  if (sample.startsWith("[") && sample.endsWith("]")) {
    try {
      JSON.parse(sample);
      return "json";
    } catch {
      // Other languages also use brackets, e.g. Python list comprehensions.
    }
  }
  if (/^[\p{L}\d\s.,!?]+$/u.test(sample)) return "plaintext";
  const result = highlighter.highlightAuto(sample);
  return result.language ?? "plaintext";
}

export type TokenKind =
  | "plain" | "comment" | "keyword" | "operator" | "string" | "number"
  | "function" | "property" | "variable" | "type" | "punctuation"
  | "tag" | "attribute" | "builtin" | "parameter";

export type Token = { text: string; kind: TokenKind };

const scopes: Record<string, TokenKind> = {
  comment: "comment", doctag: "comment", quote: "comment",
  keyword: "keyword", meta: "keyword", deletion: "keyword",
  operator: "operator", punctuation: "punctuation",
  string: "string", regexp: "string", char: "string", link: "string", code: "string",
  number: "number", literal: "number", symbol: "number",
  title: "function", section: "function", addition: "function",
  property: "property", variable: "variable", params: "parameter",
  type: "type", class: "type", built_in: "builtin",
  tag: "tag", name: "tag", attr: "attribute", attribute: "attribute",
  "selector-tag": "tag", "selector-id": "function", "selector-class": "function",
  "selector-pseudo": "keyword", "selector-attr": "attribute",
};

function getKind(classes: string, parent: TokenKind): TokenKind {
  const [name, modifier] = classes.replace(/^hljs-/, "").split(" ");
  if (name === "title" && modifier === "class_") return "type";
  if (name === "variable" && modifier === "language_") return "builtin";
  if (name === "attr" && parent === "parameter") return "parameter";
  return scopes[name] ?? "plain";
}

const jsBuiltins = /^(?:Array|Boolean|Date|Error|JSON|Map|Math|Number|Object|Promise|RegExp|Set|String|Symbol|URL|console|document|window)$/;
const tsTypes = /^(?:any|bigint|boolean|never|number|object|string|symbol|unknown|void)$/;
const lexemes = /\s+|[$_\p{ID_Start}][$\p{ID_Continue}]*|[=+*/%<>!&|^~?-]+|./gu;

// Supplement unstyled spans. Grammars often leave calls, operators and
// identifiers unclassified, including those in template interpolations.
function classify(word: string, kind: TokenKind, script: boolean, code: string, end: number): TokenKind {
  if (/^\s/.test(word)) return "plain";
  if (/^[=+*/%<>!&|^~?-]/.test(word)) return "operator";
  if (/^[.,:;()[\]{}]$/.test(word)) return "punctuation";
  if (!/^[$_\p{ID_Start}]/u.test(word)) return kind;
  if (script && jsBuiltins.test(word)) return "builtin";
  if (kind === "parameter") return script && tsTypes.test(word) ? "type" : kind;
  const next = code.slice(end, end + 200).trimStart();
  if (next.startsWith("(")) return "function";
  if (code[end - word.length - 1] === ".") return "property";
  if (script && next.startsWith("=>")) return "parameter";
  if (script && /^=\s*(?:async\s*)?(?:function\b|\([^)]*\)[^=;]*=>)/.test(next)) return "function";
  return "variable";
}

function plainLines(code: string): Token[][] {
  return code.split("\n").map((text) => text ? [{ text, kind: "plain" }] : []);
}

export function tokenize(code: string, languageId: string): Token[][] {
  const language = languageId === "auto" ? detectLanguage(code) : languageId;
  const grammar = highlighter.getLanguage(language);
  if (!grammar || !code) return plainLines(code);
  const typed = grammar.name === "TypeScript";
  const script = grammar.name === "JavaScript" || typed;
  const prose = /^(?:HTML, XML|Markdown|Diff)$/.test(grammar.name ?? "");
  const source = code.slice(0, 65536);
  const { value, errorRaised } = highlighter.highlight(source, { language, ignoreIllegals: true });
  if (errorRaised) return plainLines(code);

  const lines: Token[][] = [[]];
  const stack: TokenKind[] = ["plain"];
  let offset = 0;
  function push(text: string, kind: TokenKind) {
    const parts = text.split("\n");
    for (let index = 0; index < parts.length; index++) {
      if (index) lines.push([]);
      if (parts[index]) lines[lines.length - 1].push({ text: parts[index], kind });
    }
  }

  // Only interpret highlight.js span boundaries. Take all visible text directly
  // from the input, never from the markup or the DOM.
  for (const [part, classes] of value.matchAll(/<span class="([^"]+)">|<\/span>|[^<]+/g)) {
    let kind = stack[stack.length - 1];
    if (classes) {
      stack.push(getKind(classes, kind));
    } else if (part === "</span>") {
      stack.pop();
    } else {
      const length = part.replace(/&(?:lt|gt|amp|quot|#x27);/g, ".").length;
      const text = source.slice(offset, offset + length);
      if (!prose && (kind === "plain" || kind === "parameter")) {
        for (const [word] of text.matchAll(lexemes)) {
          offset += word.length;
          push(word, classify(word, kind, script, code, offset));
        }
      } else {
        offset += text.length;
        if (script && kind === "type" && jsBuiltins.test(text)) kind = "builtin";
        if (typed && kind === "builtin" && tsTypes.test(text)) kind = "type";
        // Typed arrows with an explicit return type may use attribute scopes.
        if (typed && kind === "attribute" && /^\??\s*:[^(){}]*\)\s*:[^=]*=>/.test(code.slice(offset, offset + 200))) {
          kind = "parameter";
        }
        push(text, kind);
      }
    }
  }
  // Keep very large pastes intact without running a grammar on the entire file.
  if (offset < code.length) push(code.slice(offset), "plain");
  return lines;
}
