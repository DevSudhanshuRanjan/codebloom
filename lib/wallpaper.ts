import { fonts, getTheme, type Design } from "./design";
import type { Token } from "./syntax";
import { drawEditor } from "./editor";

export type Scene = { design: Design; lines: Token[][]; filename: string; language: string };

function surface(width: number, height: number) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Unable to create a canvas");
  return ctx;
}

const fontWeight = (font: Design["font"]) => font === "IBM Plex Mono" ? 500 : 550;

export async function loadTypeface(font: Design["font"], code: string) {
  const spec = `${fontWeight(font)} 32px "${fonts[font]}"`;
  await Promise.all([
    document.fonts.load(spec, code),
    document.fonts.load('500 16px "Geist Variable"'),
    ...(font === "JetBrains Mono" ? [document.fonts.load("italic " + spec, code)] : []),
  ]);
}

function light(
  ctx: CanvasRenderingContext2D, x: number, y: number, radius: number, color: string,
) {
  const { width, height } = ctx.canvas;
  const gradient = ctx.createRadialGradient(x * width, y * height, 0, x * width, y * height, radius);
  gradient.addColorStop(0, color);
  gradient.addColorStop(1, color + "00");
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, width, height);
}

function drawText(ctx: CanvasRenderingContext2D, { design: d, lines }: Scene) {
  const { width: w, height: h } = ctx.canvas;
  const { ink } = getTheme(d.theme);
  const size = Math.max(w / 35, Math.min(w / 14, h / 36)) * (d.zoom / 100);
  const leading = size * (d.lineHeight / 100);
  const font = `${fontWeight(d.font)} ${size}px "${fonts[d.font]}", monospace`;
  const angle = d.tilt * Math.PI / 180;
  const cos = Math.cos(angle), sin = Math.sin(angle);
  const depth = d.perspective ? -sin * 1.18 / Math.max(w, h) : 0;
  const centerX = w / 2;
  const centerY = h * (0.5 + d.y);
  ctx.font = font;
  ctx.textBaseline = "middle";
  const cell = ctx.measureText("0").width;
  const numberWidth = d.showNumbers ? String(lines.length).length + 2 : 0;
  let columns = 0;
  for (const row of lines) {
    let length = 0;
    for (const token of row) length += token.text.replaceAll("\t", "  ").length;
    columns = Math.max(columns, length);
  }
  // Long snippets intentionally run out of frame, like a close-up of a display.
  // Keep the start of the line within reach even for long, unwrapped source.
  const left = -Math.min((columns + numberWidth) * cell / 2, w * (w > h ? 0.405 : 0.435));
  const maxRadius = Math.hypot(w, h) * 1.5 + Math.abs(h * d.y);
  let index = 0;
  for (const row of lines) {
    const y = (index - (lines.length - 1) / 2) * leading;
    index++;
    if (Math.abs(y) > maxRadius) continue;
    let x = left;
    const number: Token = { kind: "comment", text: String(index).padStart(numberWidth - 2) + "  " };
    for (const token of d.showNumbers ? [number, ...row] : row) {
      if (x > maxRadius) break;
      const italic = d.font === "JetBrains Mono" && (token.kind === "comment" ||
        /^(const|function|class|let|var|async|def|fn)$/.test(token.text));
      ctx.font = italic ? "italic " + font : font;
      ctx.fillStyle = italic && token.kind === "keyword" && d.theme === "Monokai" ? ink.type : ink[token.kind];
      for (const char of token.text) {
        if (x > maxRadius) break;
        if (char !== " " && char !== "\t") {
          // Project onto a tilted plane. The local derivatives retain sharp glyphs
          // at every export resolution without rasterizing and stretching a bitmap.
          const z = 1 + x * depth;
          if (z > 0.1) {
            const px = (cos * x - sin * y) / z;
            const py = (sin * x + cos * y) / z;
            ctx.setTransform((cos - depth * px) / z, (sin - depth * py) / z,
              -sin / z, cos / z, centerX + px, centerY + py);
            ctx.fillText(char, 0, 0);
          }
        }
        x += char === "\t" ? 2 * cell : cell;
      }
    }
  }
  ctx.resetTransform();
}

// A downsampled layer also provides a soft focus fallback on browsers without canvas filters.
function soften(source: HTMLCanvasElement, radius: number) {
  const scale = Math.max(0.08, Math.min(0.85, 1.8 / radius));
  const w = Math.max(1, Math.round(source.width * scale));
  const h = Math.max(1, Math.round(source.height * scale));
  const small = surface(w, h);
  small.imageSmoothingQuality = "high";
  small.drawImage(source, 0, 0, w, h);
  if (!("filter" in small)) return small;
  const result = surface(w, h);
  result.filter = `blur(${radius * scale}px)`;
  result.drawImage(small.canvas, 0, 0);
  return result;
}

// Complementary masks cross-fade between focus planes. Simple stacking would
// brighten the center and leave a halo around every sharp letter.
function focus(layer: CanvasRenderingContext2D, alpha: number[]) {
  const { width, height } = layer.canvas;
  layer.save();
  layer.scale(width, height);
  layer.globalCompositeOperation = "destination-in";
  const mask = layer.createRadialGradient(.48, .5, 0, .48, .5, .69);
  const stops = [.34, .56, .77, .98];
  alpha.forEach((value, index) => mask.addColorStop(stops[index], `rgba(0,0,0,${value})`));
  layer.fillStyle = mask;
  layer.fillRect(0, 0, 1, 1);
  layer.restore();
}

let noise: HTMLCanvasElement | undefined;

function noiseTile() {
  if (noise) return noise;
  const tile = surface(256, 256);
  const pixels = tile.createImageData(256, 256);
  let seed = 1329;
  for (let i = 0; i < pixels.data.length; i += 4) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    const value = seed >>> 24;
    pixels.data[i] = pixels.data[i + 1] = pixels.data[i + 2] = value;
    pixels.data[i + 3] = 255;
  }
  tile.putImageData(pixels, 0, 0);
  noise = tile.canvas;
  return noise;
}

export function paint(canvas: HTMLCanvasElement, scene: Scene) {
  const { design: d } = scene;
  const { width: w, height: h } = canvas;
  const theme = getTheme(d.theme);
  const ctx = canvas.getContext("2d", { alpha: false });
  if (!ctx) throw new Error("Could not draw the wallpaper");
  const base = Math.max(w, h);
  ctx.save();
  ctx.fillStyle = theme.background;
  ctx.fillRect(0, 0, w, h);
  ctx.globalAlpha = d.glow / 100;
  light(ctx, .96, .06, base * .67, theme.light[0]);
  light(ctx, .02, .94, base * .58, theme.light[1]);
  ctx.restore();

  const text = surface(w, h);
  const editor = d.layout === "editor";
  if (editor) {
    drawEditor(text, scene);
    if (d.glow) {
      text.save();
      text.globalAlpha = d.glow / 175;
      light(text, 1, 0, base * .7, theme.light[0]);
      light(text, 0, 1, base * .6, theme.light[1]);
      text.restore();
    }
  } else {
    drawText(text, scene);
  }
  ctx.save();
  if (d.glow && !editor) {
    ctx.save();
    ctx.globalCompositeOperation = "screen";
    ctx.globalAlpha = (d.glow / 100) ** 1.55;
    ctx.drawImage(soften(text.canvas, base * .005).canvas, 0, 0, w, h);
    ctx.restore();
  }
  if (d.blur) {
    const radius = (d.blur / 100) * base * .012;
    const far = soften(text.canvas, radius);
    const middle = soften(text.canvas, radius * .32);
    // At the high end soften short snippets that sit entirely in the focal area.
    const centerBlur = Math.max(0, (d.blur - 60) / 40);
    focus(text, [1 - centerBlur, .77 * (1 - centerBlur), 0, 0]);
    focus(middle, [centerBlur, .23 + .77 * centerBlur, .83, 0]);
    focus(far, [0, 0, .17, 1]);
    text.globalCompositeOperation = "lighter";
    text.drawImage(far.canvas, 0, 0, w, h);
    text.drawImage(middle.canvas, 0, 0, w, h);
  }
  ctx.drawImage(text.canvas, 0, 0);
  if (editor && d.glow) {
    ctx.globalCompositeOperation = "screen";
    ctx.globalAlpha = (d.glow / 100) ** 1.55 * .55;
    ctx.drawImage(soften(text.canvas, base * .003).canvas, 0, 0, w, h);
  }
  ctx.restore();
  ctx.save();
  const vignette = ctx.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, Math.hypot(w, h) / 2);
  vignette.addColorStop(.36, "transparent");
  vignette.addColorStop(1, d.theme === "GitHub Light" ? "#1a223313" : "#02030a80");
  ctx.fillStyle = vignette;
  if (!editor) ctx.fillRect(0, 0, w, h);
  if (d.grain) {
    ctx.globalAlpha = d.grain * .00145;
    ctx.fillStyle = ctx.createPattern(noiseTile(), "repeat")!;
    ctx.fillRect(0, 0, w, h);
  }
  ctx.restore();
}

export type Format = "png" | "jpeg" | "webp";

export async function exportWallpaper(scene: Scene, format: Format) {
  const { width, height } = scene.design.device;
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  paint(canvas, scene);
  const blob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((b) => b ? resolve(b) : reject(new Error("Encoding failed")), "image/" + format, .97);
  });
  const download = document.createElement("a");
  download.href = URL.createObjectURL(blob);
  const ext = blob.type.split("/")[1];
  download.download = `codebloom-${width}x${height}.${ext === "jpeg" ? "jpg" : ext}`;
  download.click();
  setTimeout(() => URL.revokeObjectURL(download.href), 30_000);
  return ext;
}
