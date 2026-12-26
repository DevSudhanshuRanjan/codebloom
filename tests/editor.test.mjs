import assert from "node:assert/strict";
import test from "node:test";
import { defaultDesign, devices, restoreDesign, sample, switchLayout } from "../lib/design.ts";
import { codeLayout, editorFrame, editorRows, headerShift } from "../lib/editor-layout.ts";
import { editorFiles, filenameHint, inferFilename, languageFromName } from "../lib/files.ts";
import { languages } from "../lib/syntax.ts";

test("the sample is home.js and every language has distinct sibling files", () => {
  assert.equal(inferFilename(sample, "javascript"), "home.js");
  for (const { id } of languages) {
    const active = inferFilename("", id);
    assert.equal(languageFromName(active), id);
    const { files, root } = editorFiles(active, id);
    assert.ok(files.length >= 3);
    assert.equal(files[1], active);
    assert.equal(new Set([...files, ...root]).size, files.length + root.length);
  }
});

test("explicit comments, named components and classes get meaningful filenames", () => {
  assert.equal(filenameHint("// File: src/components/dashboard.tsx\nexport default function Home() {}"), "dashboard.tsx");
  assert.equal(inferFilename("import X from './other';\nexport default function UserCard() { return <X />; }", "typescript"), "UserCard.tsx");
  assert.equal(inferFilename("class StarMap:\n    pass", "python"), "star_map.py");
  assert.equal(inferFilename("public class Counter {}", "java"), "Counter.java");
  assert.equal(languageFromName("device-picker.tsx"), "typescript");
  assert.equal(languageFromName("no-extension"), undefined);
});

test("custom device, theme and independent framing round trip through JSON", () => {
  const device = { kind: "custom", name: "Custom", width: 1440, height: 900 };
  const editor = { ...defaultDesign, device, tilt: 4, zoom: 130, textZoom: 70, theme: "Andromeda", wordWrap: false, y: -.25 };
  const closeup = { ...switchLayout(editor), tilt: -8, blur: 72, zoom: 90 };
  const saved = restoreDesign(JSON.parse(JSON.stringify(closeup)));
  assert.deepEqual(saved, closeup);
  assert.deepEqual(switchLayout(saved), { ...editor, alternate: savedFrame(closeup) });
  function savedFrame({ tilt, blur, glow, grain, lineHeight, perspective, showNumbers, zoom, y }) {
    return { tilt, blur, glow, grain, lineHeight, perspective, showNumbers, zoom, y };
  }
});

test("previously saved horizontal offsets are ignored and wrapping defaults on", () => {
  const restored = restoreDesign({ x: .3, alternate: { x: -.5 } });
  assert.deepEqual(restored, defaultDesign);
  assert.equal(restored.wordWrap, true);
});

test("old downward offsets cannot create blank space above the editor source", () => {
  const editor = restoreDesign({ y: .34, alternate: { y: .12 } });
  assert.equal(editor.y, 0);
  assert.equal(editor.alternate.y, .12);
  const closeup = restoreDesign({ layout: "closeup", y: .15, alternate: { y: .28 } });
  assert.equal(closeup.y, .15);
  assert.equal(switchLayout(closeup).y, 0);
  assert.equal(restoreDesign({ y: -.2 }).y, -.2);
});

test("the Explorer stays at the left edge and code fills the rest at every editor size", () => {
  const lines = Array.from({length: 24}, () => [{ text: "x".repeat(64), kind: "plain" }]);
  for (const device of devices) {
    for (let zoom = 20; zoom <= 300; zoom += 10) {
      const design = restoreDesign({ device, zoom });
      const frame = editorFrame(design);
      assert.equal(frame.left, 0);
      const code = codeLayout(design, lines, frame, .6);
      assert.equal(code.sidebar, frame.portrait ? 0 : 228);
      const pane = frame.viewW - code.sidebar;
      if (!frame.portrait) {
        const used = (code.left - code.sidebar + 64 * code.cell) / pane;
        assert.ok(used > .9 && used < .99);
      }
      assert.ok(code.left + code.columns * code.cell <= frame.viewW);
    }
  }
});

test("text controls do not resize the editor, manual text size is independent of editor zoom", () => {
  const lines = [[{ text: "x".repeat(64), kind: "plain" }]];
  const frame = editorFrame(defaultDesign);
  const normal = codeLayout(defaultDesign, lines, frame, .6);
  const enlarged = restoreDesign({ textZoom: 150 });
  const large = codeLayout(enlarged, lines, frame, .6);
  assert.deepEqual(editorFrame(enlarged), frame);
  assert.equal(large.sidebar, normal.sidebar);
  assert.ok(Math.abs(large.size / normal.size - 1.5) < 1e-8);
  assert.ok(large.columns < normal.columns);
  assert.equal(restoreDesign({ textZoom: -1 }).textZoom, 100);
  for (const zoom of [20, 50, 90, 100, 160, 300]) {
    const manual = restoreDesign({ zoom, textZoom: 120, fitWidth: false });
    const f = editorFrame(manual);
    const code = codeLayout(manual, lines, f, .6);
    assert.ok(Math.abs(code.size * f.scale - 18.1 * 1.2 * frame.scale) < 1e-8);
  }
});

test("the entire editor scales uniformly and covers each wallpaper corner", () => {
  for (const device of devices) {
    const original = editorFrame({ ...defaultDesign, device });
    for (const perspective of [false, true]) {
      for (const zoom of [20, 50, 80, 100, 160, 300]) {
        for (let tilt = -45; tilt <= 45; tilt++) {
          const { a,b,c,d,w,h,scale } = editorFrame({ device, perspective, tilt, zoom });
          assert.ok(Math.abs(scale / original.scale - zoom / 100) < 1e-8);
          for (const x of [-device.width / 2, device.width / 2]) {
            for (const y of [-device.height / 2, device.height / 2]) {
              const det = scale * (a*d - b*c);
              assert.ok(Math.abs((d*x - c*y) / det) <= w/2 + 1e-8);
              assert.ok(Math.abs((a*y - b*x) / det) <= h/2 + 1e-8);
            }
          }
        }
      }
    }
  }
});

test("zooming out keeps the Explorer and active tab in view with no gap before line one", () => {
  const lines = sample.split("\n").map(text => [{ text, kind: "plain" }]);
  for (const zoom of [20, 30, 40, 50, 60, 70, 80, 90, 100]) {
    for (const perspective of [false, true]) {
      const f = editorFrame({ ...defaultDesign, zoom, tilt: -16, perspective });
      for (const [x, y] of [[18, 24], [425, 24], [300, 96]]) {
        const dx = x + f.left - f.w / 2, dy = y + f.top - f.h / 2;
        assert.ok(Math.abs(f.a * dx + f.c * dy) < f.viewW / 2);
        assert.ok(Math.abs(f.b * dx + f.d * dy) < f.viewH / 2);
      }
      assert.equal(headerShift(f, 300, 82, 27, lines.length, f.h - f.top - 110), 0);
    }
  }
});

test("short snippets stay in the crop at steep angles and flush below the tabs when level", () => {
  for (const device of devices.filter(item => item.name === "Desktop" || item.name === "Phone")) {
    for (const tilt of [-45, 0, 45]) {
      const f = editorFrame({ ...defaultDesign, device, zoom: 80, tilt });
      const [left, top, step] = f.portrait ? [f.insetX + 72, 108, 33] : [300, 82, 27];
      const inset = headerShift(f, left, top, step, 1, f.h - f.top - top - 38);
      if (!tilt) assert.equal(inset, 0);
      const x = f.left + left - f.w / 2, y = f.top + top + inset + step / 2 - f.h / 2;
      assert.ok(Math.abs(f.a * x + f.c * y) < f.viewW / 2);
      assert.ok(Math.abs(f.b * x + f.d * y) < f.viewH / 2);
    }
  }
});

test("wrap keeps colors, line numbers, blank lines and unbroken identifiers", () => {
  const lines = [
    [{ kind: "keyword", text: "const " }, { kind: "variable", text: "longName" }],
    [],
    [{ kind: "comment", text: "\t// 🌈" }],
  ];
  const rows = Array.from(editorRows(lines, 7, true));
  const text = row => row.tokens.map(t => t.text).join("");
  assert.deepEqual(rows.map(text), ["const ", "longNam", "e", "", "  // 🌈"]);
  assert.deepEqual(rows.filter(row => !row.continuation).map(row => row.line), [1, 2, 3]);
  assert.equal(rows[2].tokens[0].kind, "variable");
  assert.deepEqual(Array.from(editorRows(lines, 7, false), text), ["const l", "", "  // 🌈"]);
  assert.equal(lines[0][1].text, "longName");
});

test("invalid local settings cannot cause oversized canvases or invalid line spacing", () => {
  const safe = restoreDesign({
    theme: "bad", device: { kind: "custom", width: 6000, height: 6000 },
    font: "__proto__", lineHeight: 0, x: Infinity, zoom: -4, alternate: { blur: -4 },
  });
  assert.deepEqual(safe, defaultDesign);
});
