import { fonts, getTheme } from "./design";
import { codeLayout, editorFrame, editorRows, headerShift } from "./editor-layout";
import { editorFiles } from "./files";
import { languages } from "./syntax";
import type { Scene } from "./wallpaper";

const marks: Record<string, [string, string]> = {
  js: ["JS", "#f6d84b"], ts: ["TS", "#54a9fc"], jsx: ["⚛", "#55cdfb"], tsx: ["⚛", "#55cdfb"],
  css: ["#", "#60b9ff"], scss: ["S", "#e781b1"], html: ["<>", "#ff824b"], xml: ["<>", "#f89063"],
  py: ["Py", "#62b5f4"], rs: ["R", "#fc996e"], java: ["J", "#fc9363"], go: ["Go", "#52c8e5"],
  md: ["M", "#6bb9fa"], json: ["{}", "#eec951"], lock: ["{}", "#eec951"], gitignore: ["◆", "#fc7755"],
  sql: ["DB", "#f49a54"], rb: ["◆", "#ef636d"], sh: ["$_", "#88cc69"], png: ["▧", "#53cfb5"],
  php: ["php", "#aaa8ff"], cs: ["C#", "#b885fd"], cpp: ["C+", "#61a1ef"],
};

function shorten(value: string, length: number) {
  if (value.length <= length) return value;
  return value.slice(0, length - 6) + "…" + value.slice(-5);
}

// Draw all editor elements in logical pixels. The same proportions are used for
// the small preview, Retina and 4K exports, independently of screen density.
export function drawEditor(ctx: CanvasRenderingContext2D, scene: Scene) {
  const { design: d, lines, filename, language } = scene;
  const theme = getTheme(d.theme);
  const { ink } = theme;
  const { files, web, root } = editorFiles(filename, language);
  const label = languages.find((item) => item.id === language)?.name ?? "Plain text";
  const { width, height } = ctx.canvas;
  const frame = editorFrame(d);
  const { scale, portrait, a, b, c, d: vertical } = frame;
  const w = frame.w - frame.left;
  const bar = portrait ? 64 : 48, crumb = portrait ? 44 : 34, status = portrait ? 38 : 28;
  const top = bar + crumb;
  ctx.save();
  const codeFont = (px: number) => (d.font === "IBM Plex Mono" ? "500 " : "480 ") + px + 'px "' + fonts[d.font] + '", monospace';
  ctx.font = codeFont(100);
  const { sidebar, size, cell, left, columns } = codeLayout(d, lines, frame, ctx.measureText("0").width / 100);
  const font = codeFont(size);
  const leading = size * d.lineHeight / 100;
  const rows = editorRows(lines, columns, d.wordWrap);
  const available = frame.h - frame.top - top - status;
  const visible = Math.max(1, Math.floor(available / leading));
  const page = [];
  // Scroll only through existing rows. An old saved offset or a change in
  // wrapping must never leave the viewport floating above or below the file.
  const requested = Math.max(0, Math.round(-d.y * frame.viewH / leading));
  let count = 0;
  for (const row of rows) {
    page.push(row);
    count++;
    if (count >= requested + visible) break;
    if (page.length > visible * 2) page.splice(0, visible);
  }
  frame.top += headerShift(frame, left, top, leading, count, available);
  const h = frame.h - frame.top;
  const light = d.theme === "GitHub Light";
  const muted = light ? "#5f6874" : "#a2a8b6";
  const dim = light ? "#828997" : "#696f80";
  const accent = light ? "#0869b4" : ink.builtin;
  const rule = light ? "#26304326" : "#c3d1ef22";
  const selected = light ? "#135caa13" : accent + "18";
  const fontFamily = '"Geist Variable", sans-serif';
  ctx.scale(width / d.device.width, height / d.device.height);
  ctx.translate(d.device.width / 2, d.device.height / 2);
  ctx.transform(a, b, c, vertical, 0, 0);
  ctx.scale(scale, scale);
  ctx.translate(-frame.w / 2, -frame.h / 2);
  ctx.textBaseline = "middle";
  ctx.lineJoin = "round";
  ctx.lineCap = "round";
  const rect = (x: number, y: number, a: number, b: number, color: string) => {
    ctx.fillStyle = color;
    ctx.fillRect(x, y, a, b);
  };
  function text(str: string, x: number, y: number, color: string, size = 15, weight = 450, align: CanvasTextAlign = "left") {
    ctx.font = weight + " " + size + "px " + fontFamily;
    ctx.fillStyle = color;
    ctx.textAlign = align;
    ctx.fillText(str, x, y);
  }
  function path(points: number[], color: string, thickness = 1.5) {
    ctx.beginPath();
    ctx.moveTo(points[0], points[1]);
    for (let i = 2; i < points.length; i += 2) ctx.lineTo(points[i], points[i + 1]);
    ctx.lineWidth = thickness;
    ctx.strokeStyle = color;
    ctx.stroke();
  }
  function arrow(x: number, y: number, open = false) {
    path(open ? [x - 5, y - 2, x, y + 3, x + 5, y - 2] : [x - 2, y - 5, x + 3, y, x - 2, y + 5], muted);
  }
  function badge(file: string, x: number, y: number, size = 16) {
    const ext = file.split(".").pop()!.toLowerCase();
    const [mark, color] = marks[ext] ?? [ext.slice(0, 2).toUpperCase(), "#a4a7ee"];
    if (ext === "tsx" || ext === "jsx") {
      ctx.strokeStyle = color;
      ctx.lineWidth = 1.2;
      for (let i = 0; i < 3; i++) {
        ctx.beginPath();
        ctx.ellipse(x, y, size * .59, size * .22, i * Math.PI / 3, 0, 2 * Math.PI);
        ctx.stroke();
      }
      rect(x - 1.5, y - 1.5, 3, 3, color);
    } else if (["js","ts","md"].includes(ext)) {
      rect(x - size/2, y - size/2, size, size, color);
      text(mark, x, y + 1, "#14202a", size * .62, 820, "center");
    } else {
      text(mark, x, y, color, mark.length > 1 ? size * .84 : size * 1.12, 730, "center");
    }
  }

  rect(-1, -1, frame.w + 2, frame.h + 2, theme.background);
  rect(-1, -1, frame.w + 2, frame.h + 2, light ? "#ffffff99" : "#8995cf0e");
  rect(0, 0, frame.w, frame.top + bar, light ? "#1725410d" : "#02050c54");
  ctx.translate(frame.left, frame.top);
  // Continue the window above the tabs where the tilted crop reveals it.
  // All of this chrome moves with the file tree and the first line.
  if (frame.top > 0) {
    rect(-frame.left, -frame.top, frame.w, frame.top, light ? "#ffffff88" : "#939fc112");
    rect(-frame.left, -1, frame.w, 1, rule);
    for (const [i, color] of ["#ff605c", "#ffbd44", "#38c969"].entries()) {
      ctx.beginPath();
      ctx.arc(28 + i * 22, -29, 7, 0, Math.PI * 2);
      ctx.fillStyle = color;
      ctx.fill();
    }
    for (const direction of [-1, 1]) {
      const x = 142 + direction * 19;
      path([x, -36, x + direction * 7, -29, x, -22], muted);
      path([x + direction * 7, -29, x - direction * 9, -29], muted);
    }
    if (w > 500) {
      const fieldWidth = Math.min(444, w - 320);
      const x = (w - fieldWidth) / 2 + 40;
      ctx.beginPath();
      ctx.roundRect(x, -46, fieldWidth, 34, 7);
      ctx.fillStyle = light ? "#2436540a" : "#a9bcea0e";
      ctx.fill();
      ctx.strokeStyle = rule;
      ctx.lineWidth = 1;
      ctx.stroke();
      text("codebloom", x + fieldWidth / 2, -29, muted, 15, 480, "center");
    }
    for (let i = 0; i < 3; i++) {
      const x = w - 101 + i * 35;
      path([x,-36,x+17,-36,x+17,-22,x,-22,x,-36], muted);
      if (i === 1) path([x,-27,x+17,-27], muted);
      else path([x+(i ? 12 : 5),-36,x+(i ? 12 : 5),-22], muted);
    }
    if (frame.top > 56) {
      rect(-frame.left, -frame.top, frame.w, frame.top - 56, light ? "#263a6309" : "#0709104a");
      rect(-frame.left, -56, frame.w, 1, rule);
      let start = 23;
      for (const item of ["Code", "File", "Edit", "Selection", "View", "Go", "Run", "Terminal", "Help"]) {
        if (start + 90 > w) break;
        text(item, start, -81, ink.plain, 16, item === "Code" ? 650 : 460);
        start += ctx.measureText(item).width + 25;
      }
    }
  }
  if (sidebar) {
    ctx.save();
    ctx.beginPath();
    ctx.rect(-frame.left, 0, sidebar + frame.left, h - status);
    ctx.clip();
    rect(-frame.left, 0, sidebar + frame.left, h, light ? "#263a6309" : "#0709104a");
    text("Explorer", 18, bar / 2, accent, 16, 600);
    text("•••", sidebar - 34, bar / 2, muted, 13);
    arrow(21, 65, true);
    text("codebloom", 35, 65, ink.plain, 15, 560);
    let row = 96;
    function folder(name: string, indent: number, color: string, open = false) {
      const x = 33 + indent * 18;
      arrow(x, row, open);
      rect(x + 14, row - 7, 8, 4, color);
      rect(x + 14, row - 5, 16, 11, color);
      if (open) path([x + 15, row + 5, x + 18, row - 2, x + 31, row - 2], "#ffffff74");
      text(name, x + 39, row, open ? ink.plain : muted);
      row += 29;
    }
    function entry(file: string, indent: number) {
      const active = file === filename;
      if (active) {
        rect(-frame.left, row - 14, sidebar + frame.left, 29, selected);
        rect(0, row - 14, 3, 29, accent);
      }
      const x = 37 + indent * 18;
      badge(file, x, row, 15);
      text(shorten(file, indent ? 18 : 21), x + 17, row, active ? accent : muted, 15, active ? 560 : 430);
      row += 29;
    }
    folder(".vscode", 0, "#849aa8");
    folder(web ? "public" : "assets", 0, "#6bc9b3");
    folder("src", 0, "#62b2ef", true);
    const guideTop = row - 13;
    folder(web ? "components" : "lib", 1, "#90c96d");
    folder(web ? "hooks" : "utils", 1, "#c398e9");
    for (const file of files) entry(file, 1);
    rect(33, guideTop, 1, row - 15 - guideTop, rule);
    folder("tests", 0, "#ebae61");
    for (const file of root) entry(file, 0);
    if (row + 52 < h - status) {
      for (const [i, title] of ["Timeline", "Outline"].entries()) {
        const y = h - status - 17 - i * 34;
        rect(0, y - 17, sidebar, 1, rule);
        arrow(20, y);
        text(title, 35, y, muted, 14, 530);
      }
    }
    rect(sidebar - 1, 0, 1, h, rule);
    ctx.restore();
  }

  // The selected file is always visible, even on narrow portrait wallpapers.
  const compact = portrait || w - sidebar < 520;
  const tabs = compact ? [filename, ...files.filter((f) => f !== filename)] : files;
  let x = sidebar;
  const tabSize = portrait ? 21 : 16;
  const controls = compact ? 48 : 112;
  for (const file of tabs) {
    const active = file === filename;
    ctx.font = "500 " + tabSize + "px " + fontFamily;
    const space = w - controls - x;
    const closeIcon = active && space >= 175;
    const padding = closeIcon ? 88 : 56;
    let title = shorten(file, portrait ? 15 : 23);
    if (active) {
      for (let n = title.length - 1; n >= 6 && ctx.measureText(title).width + padding > space; n--) {
        title = shorten(file, n);
      }
    }
    const tabWidth = Math.min(active ? space : Infinity,
      Math.max(portrait ? 163 : 135, ctx.measureText(title).width + (active ? padding : 67)));
    if (x + tabWidth > w - controls) break;
    if (active) {
      rect(x, 0, tabWidth, bar, theme.background);
      rect(x, 0, tabWidth, bar, selected);
      rect(x, bar - 2, tabWidth, 2, accent);
    }
    if (closeIcon) {
      path([x+tabWidth-27, bar/2-5, x+tabWidth-17, bar/2+5], accent);
      path([x+tabWidth-27, bar/2+5, x+tabWidth-17, bar/2-5], accent);
    }
    rect(x + tabWidth - 1, 0, 1, bar, rule);
    badge(file, x + 23, bar / 2, tabSize);
    text(title, x + 41, bar / 2, active ? accent : muted, tabSize, active ? 540 : 430);
    x += tabWidth;
  }
  const mid = bar / 2;
  if (!compact) {
    path([w-98,mid-8,w-86,mid,w-98,mid+8,w-98,mid-8], muted);
    path([w-67,mid-7,w-52,mid-7,w-52,mid+7,w-67,mid+7,w-67,mid-7], muted);
    path([w-59.5,mid-7,w-59.5,mid+7], muted);
  }
  text("•••", w - 34, mid, muted, 13);
  rect(sidebar, bar, w - sidebar, 1, rule);
  const trail = bar + crumb / 2;
  text("src", sidebar + 21, trail, muted, portrait ? 19 : 15);
  arrow(sidebar + 57, trail);
  badge(filename, sidebar + 80, trail, portrait ? 19 : 15);
  text(shorten(filename, Math.min(35, Math.floor((w - sidebar - 110) / (portrait ? 11 : 9)))),
    sidebar + 98, trail, muted, portrait ? 19 : 15);

  const first = Math.max(0, page.length - visible);
  ctx.save();
  ctx.beginPath();
  ctx.rect(sidebar, top, w - sidebar, h - status - top);
  ctx.clip();
  for (let i = first; i < page.length; i++) {
    const row = page[i];
    const y = top + (i - first + .5) * leading;
    if (row.line === 1) {
      rect(sidebar, y - leading / 2, w - sidebar, leading, light ? "#6481b21a" : "#b9c7ff0e");
    }
    if (d.showNumbers && !row.continuation) {
      ctx.font = font;
      ctx.textAlign = "right";
      ctx.fillStyle = row.line === 1 ? ink.plain : dim;
      ctx.fillText(String(row.line), left - cell * 1.8, y);
    }
    ctx.textAlign = "left";
    let cursor = left;
    let indent = true;
    for (const token of row.tokens) {
      const str = token.text;
      if (indent) {
        const spaces = str.match(/^ +/)?.[0].length ?? 0;
        for (let n = 0; n < spaces && cursor + n * cell < w; n += 2) {
          rect(cursor + n * cell, y - leading / 2, size / 18, leading, rule);
        }
        indent = spaces === str.length;
      }
      ctx.font = token.kind === "comment" && d.font === "JetBrains Mono" ? "italic " + font : font;
      ctx.fillStyle = ink[token.kind];
      ctx.fillText(str, cursor, y);
      cursor += Array.from(str).length * cell;
    }
  }
  ctx.restore();

  rect(-frame.left, h - status, frame.w, status, light ? "#e9edf3" : "#090c124f");
  rect(-frame.left, h - status, frame.w, 1, rule);
  const sy = h - status / 2;
  path([20,sy-6,20,sy+6,20,sy+2,28,sy-3,28,sy-6], accent);
  for (const [dx,dy] of [[20,-6],[20,6],[28,-6]]) rect(dx-1.7,sy+dy-1.7,3.4,3.4,accent);
  text("main", 37, sy, muted, portrait ? 18 : 13);
  if (w > 480) text(portrait ? "UTF-8      LF" : "Spaces: 2       UTF-8       LF", w - 172, sy, muted, portrait ? 17 : 13, 450, "right");
  if (w > 300) text("{ }   " + label, w - 28, sy, accent, portrait ? 17 : 13, 500, "right");
  ctx.restore();
}
