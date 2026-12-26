import assert from "node:assert/strict";
import test from "node:test";
import { detectLanguage, languages, tokenize } from "../lib/syntax.ts";

const examples = {
  bash: '#!/usr/bin/env bash\necho "hi"',
  c: '#include <stdio.h>\nint main() { printf("hi"); }',
  cpp: '#include <iostream>\nint main() { std::cout << "hi"; }',
  csharp: 'using System;\nConsole.WriteLine("hi");',
  css: ".hero { background-color: #222; }",
  dart: "void main() { print('hi'); }",
  diff: "diff --git a/one b/two\n-old\n+new",
  go: 'package main\nfunc main() { fmt.Println("hi") }',
  graphql: "query User($id: ID!) { user(id: $id) { name } }",
  html: '<div class="container">Hello!</div>',
  java: 'class Hello { public static void main(String[] args) { System.out.println("hi"); } }',
  javascript: "const double = (n) => n * 2;",
  json: '{"message":"Hello!"}',
  kotlin: 'fun main() { println("hi") }',
  lua: 'local name = "World"\nprint(name)',
  markdown: "# A title\n\nSome **bold** text",
  objectivec: '#import <Foundation/Foundation.h>\nNSLog(@"hi");',
  php: '<?php echo "hi"; ?>',
  plaintext: "Hello world",
  python: 'def greet(name):\n    print(f"Hello, {name}")',
  r: "values <- c(1, 2, 3)",
  ruby: 'def greet(name)\n  puts "Hello #{name}"\nend',
  rust: 'fn main() { println!("hi"); }',
  scss: "$blue: #00f;\n.hero { color: $blue; }",
  sql: "SELECT * FROM users WHERE active = true;",
  swift: 'import Foundation\nprint("hi")',
  typescript: "function double(n: number): number { return n * 2; }",
  xml: '<?xml version="1.0"?><page/>',
  yaml: "name: Test\nport: 3000",
};

function render(lines) {
  return lines.map((line) => line.map((token) => token.text).join("")).join("\n");
}

test("auto-detects short snippets and round trips every language", () => {
  for (const { id } of languages) {
    const example = examples[id];
    assert.equal(detectLanguage(example), id, example);
    const tokens = tokenize(example, "auto");
    assert.equal(render(tokens), example);
    assert.equal(tokens.flat().some(({ kind }) => kind !== "plain"), id !== "plaintext", id);
  }
});

test("distinguishes declarations, calls and member access in JS and TS", () => {
  const code = "function score(user) { return Math.floor(user.total * 2); }\n" +
    "const get = data => score(data);";
  const tokens = tokenize(code, "js").flat();
  for (const [text, kind] of Object.entries({
    function: "keyword", score: "function", user: "parameter", return: "keyword",
    Math: "builtin", floor: "function", total: "property", "*": "operator",
    2: "number", "(": "punctuation", get: "function", data: "parameter", "=>": "operator",
  })) {
    assert.equal(tokens.find((token) => token.text === text)?.kind, kind, text);
  }
  assert.equal(tokens.filter(({ kind, text }) => kind === "function" && text === "score").length, 2);
  const ts = tokenize("const twice = (x: number): number => x * 2;", "auto").flat();
  assert.equal(ts.find(({ text }) => text === "x")?.kind, "parameter");
  assert.equal(ts.find(({ text }) => text === "number")?.kind, "type");
});

test("preserves whitespace, entities, Unicode, untrusted markup and trailing lines", () => {
  const input = `\t/* 👋 */\r\n\nconst s = "<span>&lt; & '</span>";\n<script>alert(1)</script>\n`;
  for (const id of ["auto", "html", "typescript", "plaintext", "unknown"]) {
    assert.equal(render(tokenize(input, id)), input);
  }
  assert.deepEqual(tokenize("", "auto"), [[]]);
});

test("keeps the full text of large pastes beyond the highlighting limit", () => {
  const input = "// x".repeat(16384) + "\nconst tail = 42;\n";
  const lines = tokenize(input, "javascript");
  assert.equal(render(lines), input);
  assert.equal(lines[1][0].kind, "plain");
});
