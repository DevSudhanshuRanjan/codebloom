import type { TokenKind } from "./syntax";

export const sample = `import { Scene, PerspectiveCamera, WebGLRenderer } from 'three';
import * as THREE from 'three';

const { innerWidth: width, innerHeight: height } = window;
const scene = new Scene();
const camera = new PerspectiveCamera(75, width / height, 0.1, 1000);
const renderer = new WebGLRenderer({ antialias: true });

renderer.setSize(window.innerWidth, window.innerHeight);
document.body.appendChild(renderer.domElement);

function createParticles(count, color) {
  const geometry = new THREE.BufferGeometry();
  const positions = new Float32Array(count * 3);
  const tint = new THREE.Color(color || '#ff4785');
  for (let i = 0; i < count; i++) {
    const angle = Math.random() * Math.PI * 2;
    const radius = Math.sqrt(Math.random()) * 50;
    positions[i * 3] = Math.cos(angle) * radius;
    positions[i * 3 + 1] = Math.sin(angle) * radius;
    positions[i * 3 + 2] = Math.random() * 10;
  }

  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  const material = new THREE.PointsMaterial({ color: tint, size: 0.05 });
  return new THREE.Points(geometry, material);
}

camera.position.z = 64;
scene.add(createParticles(5000, '#a3ff82'));
renderer.render(scene, camera);`;

export type Theme = {
  name: string;
  background: string;
  light: [string, string];
  swatches: string[];
  ink: Record<TokenKind, string>;
};

function theme(
  name: string, background: string, light: [string, string],
  keyword: string, fn: string, string: string, builtin: string,
  number: string, parameter: string, plain: string, comment: string,
  overrides: Partial<Theme["ink"]> = {},
): Theme {
  return {
    name, background, light, swatches: [keyword, fn, string, builtin, number],
    ink: {
      plain, comment, keyword, string, number, parameter, builtin,
      function: fn, property: plain, variable: plain, tag: keyword,
      operator: keyword, attribute: fn, type: builtin, punctuation: plain,
      ...overrides,
    },
  };
}

export const themes: Theme[] = [
  theme("Monokai", "#111213", ["#1d6c78", "#943344"],
    "#ff3778", "#a6ed49", "#ffe572", "#66e5f2", "#b38aff", "#ffab51", "#f8f8f2", "#908f82"),
  theme("Andromeda", "#10151f", ["#006684", "#621b61"],
    "#c27dff", "#02eac3", "#ffe885", "#00c8ff", "#ff669c", "#ff9b72", "#e6e6e6", "#8290a7",
    { operator: "#ff669c", property: "#00dffc" }),
  theme("Dracula", "#222330", ["#254580", "#742c78"],
    "#ff79c6", "#50fa7b", "#f1fa8c", "#8be9fd", "#bd93f9", "#ffb86c", "#f8f8f2", "#8595c8",
    { operator: "#ff79c6" }),
  theme("Nord", "#202735", ["#2f6174", "#47427b"],
    "#81a1c1", "#88c0d0", "#a3be8c", "#8fbcbb", "#b48ead", "#d08770", "#eceff4", "#8192aa",
    { operator: "#81a1c1", property: "#ebcb8b" }),
  theme("Tokyo Night", "#151723", ["#155187", "#652c73"],
    "#bb9af7", "#7aa2f7", "#9ece6a", "#7dcfff", "#ff9e64", "#e0af68", "#c0caf5", "#7281b2",
    { operator: "#89ddff", property: "#f7768e" }),
  theme("Gruvbox", "#21201f", ["#286a5e", "#924526"],
    "#fb4934", "#b8bb26", "#fabd2f", "#83a598", "#d3869b", "#fe8019", "#ebdbb2", "#a89984",
    { operator: "#fe8019", property: "#8ec07c" }),
  theme("One Dark", "#1d2129", ["#106564", "#773249"],
    "#c678dd", "#61afef", "#98c379", "#56b6c2", "#d19a66", "#e06c75", "#dce2ec", "#788495",
    { operator: "#56b6c2", property: "#e06c75" }),
  theme("Synthwave", "#211834", ["#293cac", "#b91068"],
    "#ff7edb", "#36f9f6", "#fede5d", "#72f1b8", "#f97e72", "#feb7f9", "#f4eeff", "#9585be"),
  theme("Catppuccin", "#1e1e2e", ["#364b7d", "#783674"],
    "#cba6f7", "#89b4fa", "#a6e3a1", "#94e2d5", "#fab387", "#f2cdcd", "#cdd6f4", "#9399b2",
    { operator: "#89dceb", property: "#f38ba8" }),
  theme("Solarized", "#002b36", ["#086e7c", "#355050"],
    "#859900", "#268bd2", "#2aa198", "#b58900", "#d33682", "#cb4b16", "#cadbdb", "#829da2"),
  theme("GitHub Light", "#f6f8fa", ["#b2e2ff", "#f9c8e4"],
    "#cf222e", "#8250df", "#0a3069", "#0550ae", "#116329", "#953800", "#24292f", "#57606a"),
  theme("Rosé Pine", "#191724", ["#294e71", "#8a304d"],
    "#eb6f92", "#ebbcba", "#f6c177", "#9ccfd8", "#c4a7e7", "#ebbcba", "#e0def4", "#908caa",
    { operator: "#908caa", property: "#c4a7e7" }),
];

export type Device = {
  name: string;
  kind: "desktop" | "laptop" | "phone" | "tablet" | "custom";
  width: number;
  height: number;
};

export const devices: Device[] = [
  { name: "Desktop", kind: "desktop", width: 1920, height: 1080 },
  { name: "Desktop QHD", kind: "desktop", width: 2560, height: 1440 },
  { name: "Desktop 4K", kind: "desktop", width: 3840, height: 2160 },
  { name: "Ultrawide", kind: "desktop", width: 3440, height: 1440 },
  { name: "Laptop", kind: "laptop", width: 1366, height: 768 },
  { name: 'MacBook Air 13″', kind: "laptop", width: 2560, height: 1664 },
  { name: 'MacBook Pro 14″', kind: "laptop", width: 3024, height: 1964 },
  { name: 'MacBook Pro 16″', kind: "laptop", width: 3456, height: 2234 },
  { name: "Phone", kind: "phone", width: 1080, height: 2400 },
  { name: "iPhone", kind: "phone", width: 1179, height: 2556 },
  { name: "iPad", kind: "tablet", width: 2048, height: 2732 },
];

export const fonts = {
  "JetBrains Mono": "JetBrains Mono Variable",
  "Fira Code": "Fira Code Variable",
  "IBM Plex Mono": "IBM Plex Mono",
};

export const defaultEffects = { tilt: -12, blur: 40, glow: 30, grain: 16 };
export const editorEffects = { tilt: 0, blur: 0, glow: 0, grain: 0 };

type Framing = typeof defaultEffects & {
  lineHeight: number;
  perspective: boolean;
  showNumbers: boolean;
  zoom: number;
  y: number;
};

export type Design = Framing & {
  layout: "editor" | "closeup";
  wordWrap: boolean;
  fitWidth: boolean;
  textZoom: number;
  alternate: Framing;
  theme: string;
  font: keyof typeof fonts;
  device: Device;
};

const closeup: Framing = {
  ...defaultEffects,
  lineHeight: 150,
  perspective: true,
  showNumbers: false,
  zoom: 100,
  y: 0,
};

export const defaultDesign: Design = {
  ...closeup,
  ...editorEffects,
  showNumbers: true,
  layout: "editor",
  wordWrap: true,
  fitWidth: true,
  textZoom: 100,
  alternate: closeup,
  theme: themes[0].name,
  font: "JetBrains Mono",
  device: devices[0],
};

export function switchLayout(design: Design): Design {
  const { layout, alternate, theme, device, font, wordWrap, fitWidth, textZoom, ...frame } = design;
  return {
    ...alternate, alternate: frame, theme, device, font, wordWrap, fitWidth, textZoom,
    layout: layout === "editor" ? "closeup" : "editor",
  };
}

export function getTheme(name: string) {
  return themes.find((t) => t.name === name) ?? themes[0];
}

function numeric(value: unknown, fallback: number, min: number, max: number) {
  return typeof value === "number" && Number.isFinite(value) && value >= min && value <= max ? value : fallback;
}

function restoreFrame(frame: Partial<Framing> | undefined, fallback: Framing, editor: boolean): Framing {
  return {
    tilt: numeric(frame?.tilt, fallback.tilt, -45, 45),
    blur: numeric(frame?.blur, fallback.blur, 0, 100),
    glow: numeric(frame?.glow, fallback.glow, 0, 100),
    grain: numeric(frame?.grain, fallback.grain, 0, 100),
    lineHeight: numeric(frame?.lineHeight, fallback.lineHeight, 100, 210),
    zoom: numeric(frame?.zoom, fallback.zoom, 20, 300),
    y: numeric(frame?.y, 0, -1000, editor ? 0 : 1000),
    perspective: typeof frame?.perspective === "boolean" ? frame.perspective : fallback.perspective,
    showNumbers: typeof frame?.showNumbers === "boolean" ? frame.showNumbers : fallback.showNumbers,
  };
}

export function restoreDesign(saved?: Partial<Design>): Design {
  const base = saved?.layout === "closeup" ? switchLayout(defaultDesign) : defaultDesign;
  const size = saved?.device;
  let device = devices.find((item) => item.name === size?.name) ?? defaultDesign.device;
  if (size?.kind === "custom") {
    const { width, height } = size;
    if (Number.isInteger(width) && Number.isInteger(height) && Math.min(width, height) >= 100 &&
        Math.max(width, height) <= 6000 && width * height <= 16_000_000 &&
        Math.max(width / height, height / width) <= 5) {
      device = { name: "Custom", kind: "custom", width, height };
    }
  }
  return {
    ...restoreFrame(saved, base, base.layout === "editor"),
    alternate: restoreFrame(saved?.alternate, base.alternate, base.layout !== "editor"),
    layout: base.layout, theme: getTheme(saved?.theme ?? base.theme).name, device,
    wordWrap: typeof saved?.wordWrap === "boolean" ? saved.wordWrap : base.wordWrap,
    fitWidth: typeof saved?.fitWidth === "boolean" ? saved.fitWidth : base.fitWidth,
    textZoom: numeric(saved?.textZoom, base.textZoom, 20, 300),
    font: typeof saved?.font === "string" && Object.hasOwn(fonts, saved.font) ? saved.font : base.font,
  };
}

export function randomDesign(current: Design): Partial<Design> {
  const pick = <T,>(items: T[]) => items[Math.floor(Math.random() * items.length)];
  return {
    theme: pick(themes.filter((t) => t.name !== current.theme)).name,
    tilt: pick([-18, -14, -8, -5, 5, 8, 14]),
    zoom: pick([80, 90, 100, 110, 120]),
    blur: pick([15, 30, 45, 60]),
    glow: pick([10, 25, 40, 55]),
    grain: pick([0, 10, 20, 30]),
    y: 0,
  };
}
