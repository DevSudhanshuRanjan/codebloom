import assert from "node:assert/strict";
import test from "node:test";
import { defaultDesign, devices, getTheme, randomDesign, sample, themes } from "../lib/design.ts";
import { detectLanguage, tokenize } from "../lib/syntax.ts";

test("the sample uses the JavaScript grammar and all palettes cover its tokens", () => {
  assert.equal(detectLanguage(sample), "javascript");
  const tokens = tokenize(sample, "auto").flat();
  assert.equal(new Set(themes.map((theme) => theme.name)).size, themes.length);
  for (const theme of themes) {
    assert.equal(getTheme(theme.name), theme);
    for (const { kind } of tokens) assert.match(theme.ink[kind], /^#[0-9a-f]{6}$/i);
  }
});

test("random styles preserve the selected output device and stay in range", () => {
  for (const device of devices) {
    const current = { ...defaultDesign, device };
    const next = { ...current, ...randomDesign(current) };
    assert.equal(next.device, device);
    assert.notEqual(next.theme, current.theme);
    assert.equal(next.zoom % 10, 0);
    assert.ok(next.zoom >= 20 && next.zoom <= 300);
    assert.ok(Math.abs(next.tilt) <= 45);
    for (const amount of [next.blur, next.glow, next.grain]) {
      assert.ok(amount >= 0 && amount <= 100);
    }
  }
});
