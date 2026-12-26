import type { Design } from "./design";
import type { Token } from "./syntax";

// Measure source columns, independent of preview resolution. A single long URL
// or generated line shouldn't set the framing for the rest of the file.
function sourceColumns(lines: Token[][]) {
  const widths = [];
  for (const row of lines) {
    let length = 0;
    for (const token of row) {
      for (const char of token.text) {
        length += char === "\t" ? 2 : 1;
        if (length >= 512) break;
      }
      if (length >= 512) break;
    }
    if (length) widths.push(length);
    if (widths.length === 60) break;
  }
  widths.sort((a, b) => b - a);
  const typical = widths[Math.floor(widths.length / 20)] ?? 0;
  return Math.min(widths[0] ?? 0, typical * 1.3);
}

export function editorFrame({ device, tilt, perspective, zoom }: Design) {
  const { width, height } = device;
  const portrait = width / height < .85;
  const baseWidth = portrait ? 620 : Math.max(1210, 578 * width / height);
  const scale = width / baseWidth * zoom / 100;
  const angle = tilt * Math.PI / 180;
  const a = Math.cos(angle), b = Math.sin(angle);
  const shear = perspective ? b * .46 : 0;
  const depth = perspective ? a : 1;
  const c = a * shear - b * depth, d = b * shear + a * depth;
  // Map all four wallpaper corners back to the editor plane. The enclosing
  // rectangle covers the output even with the perspective shear enabled.
  const det = a * d - b * c;
  const w = (Math.abs(d) * width + Math.abs(c) * height) / det / scale;
  const h = (Math.abs(b) * width + Math.abs(a) * height) / det / scale;
  // w and h include the overscan needed to fill the rotated corners. Keep
  // that bleed outside the working area, especially when the UI is small.
  const viewW = width / scale, viewH = height / scale;
  const insetY = Math.max(0, (h - viewH) / 2);
  const insetX = Math.max(0, (w - viewW) / 2);
  // Only compensate for the rotated crop. The width of the source has no
  // influence on the position of the Explorer or the tabs.
  const top = portrait ? 0 : Math.min(insetY, 122, viewH * .18);
  const anchorY = c > 0 ? top + 24 : h * .6;
  const left = portrait ? 0 : Math.min(w * .16, Math.max(0,
    ((a * w - viewW) / 2 + c * (h / 2 - anchorY)) / a));
  return { a, b, c, d, w, h, scale, portrait, left, top, insetX, viewW, viewH };
}

export function codeLayout(design: Design, lines: Token[][], frame: ReturnType<typeof editorFrame>, cellRatio: number) {
  const { portrait, viewW, viewH } = frame;
  const sidebar = portrait ? 0 : 228;
  const pane = Math.min(viewW, frame.w - frame.left) - sidebar;
  const gutterCells = design.showNumbers ? Math.max(6, String(lines.length).length + 3) : 1.5;
  // Fit the code inside the pane after reserving space for the gutter. A
  // short snippet shouldn't become a headline, or a long line unreadable.
  const target = Math.min(portrait ? 40 : 100, Math.max(portrait ? 20 : 42, sourceColumns(lines)));
  const fitted = pane * .96 / ((target + gutterCells) * cellRatio);
  const manual = (portrait ? 22 : 18.1) * 100 / design.zoom;
  const size = (design.fitWidth ? Math.min(fitted, viewH / 14) : manual) * design.textZoom / 100;
  const cell = size * cellRatio;
  const gutter = Math.min(pane * .6, gutterCells * cell);
  const left = sidebar + gutter + (portrait ? frame.insetX : 0);
  const columns = Math.max(1, Math.floor((pane - gutter - cell) / cell));
  return { sidebar, size, cell, left, columns };
}
// When a steep tilt would hide the entire snippet, move the editor header
// and the source together. Never insert blank rows above line one.
export function headerShift(frame: ReturnType<typeof editorFrame>, left: number, top: number,
  leading: number, rows: number, available: number) {
  const spare = available - rows * leading;
  if (spare <= 0 || !rows) return 0;
  const { a, b, c, d, w, h, viewW, viewH } = frame;
  const x = frame.left + left - w / 2;
  const y = frame.top + top + Math.max(.5, rows - 2.5) * leading - h / 2;
  const above = (-viewH / 2 + leading - (b * x + d * y)) / d;
  const outsideLeft = c > 0 ? (-viewW / 2 + leading * .45 - (a * x + c * y)) / c : 0;
  return Math.min(spare, Math.max(0, above, outsideLeft));
}

type Row = { line: number; continuation: boolean; tokens: Token[] };

// Only lay out the rows the renderer consumes. Long pasted lines may contain
// thousands of screen rows, but the preview usually needs just a few dozen.
export function* editorRows(lines: Token[][], columns: number, wrap: boolean): Generator<Row> {
  const limit = Math.max(1, Math.floor(columns));
  for (const [index, line] of lines.entries()) {
    const cells: Token[] = [];
    let continuation = false;
    function take(count: number) {
      const tokens: Token[] = [];
      for (const cell of cells.splice(0, count)) {
        const last = tokens.at(-1);
        if (last?.kind === cell.kind) last.text += cell.text;
        else tokens.push(cell);
      }
      const row = { line: index + 1, continuation, tokens };
      continuation = true;
      return row;
    }
    source: for (const { text, kind } of line) {
      for (const char of text.replaceAll("\t", "  ")) {
        if (cells.length === limit) {
          if (!wrap) break source;
          let split = limit;
          if (char !== " ") {
            while (split && !/[\s,;([{]/.test(cells[split - 1].text)) split--;
            // Avoid a row of just indentation before a long unbroken identifier.
            if (!cells.slice(0, split).some(cell => cell.text !== " ")) split = limit;
          }
          yield take(split);
        }
        cells.push({ kind, text: char });
      }
    }
    yield take(cells.length);
  }
}
