"use client";

import Image from "next/image";
import Link from "next/link";
import { useState, useRef, type CSSProperties } from "react";
import { ArrowLeft, ArrowRight, CodeXml, Download, Maximize2, SlidersHorizontal } from "lucide-react";
import { Modal } from "./ui";

const steps = [
  { icon: CodeXml, title: "Bring your code", detail: "Paste a snippet or open a file. Codebloom detects the language and highlights the syntax." },
  { icon: SlidersHorizontal, title: "Frame your wallpaper", detail: "Choose a device, pick a color theme, then adjust the tilt, blur and text size." },
  { icon: Download, title: "Export at full size", detail: "Save a PNG, JPEG or WebP. Your project stays in this browser so you can come back and refine it." },
];

export function Guide() {
  const [open, setOpen] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);
  return (
    <>
      <button className="guide-link" ref={trigger} onClick={() => setOpen(true)}>How it works</button>
      <Modal open={open} onOpenChange={setOpen} title="How it works" className="guide-dialog" returnFocus={trigger}>
        <ol className="flex flex-col gap-6">
          {steps.map(({ icon: Icon, title, detail }) => (
            <li key={title} className="flex gap-4">
              <Icon className="mt-1 text-accent" size={21} />
              <div>
                <h3 className="font-semibold">{title}</h3>
                <p className="mt-1 text-sm leading-relaxed text-secondary">{detail}</p>
              </div>
            </li>
          ))}
        </ol>
        <Link href="/studio/" className="primary mt-7 w-full">Generate wallpaper <ArrowRight size={16}/></Link>
      </Modal>
    </>
  );
}

const wallpapers = [
  { file: "monokai", theme: "Monokai", language: "JavaScript", alt: "A JavaScript function drawing flower petals" },
  { file: "synthwave", theme: "Synthwave", language: "CSS", alt: "A CSS gradient and glow animation" },
  { file: "gruvbox", theme: "Gruvbox", language: "Rust", alt: "A Rust function blending sunrise colors" },
  { file: "tokyo", theme: "Tokyo Night", language: "TypeScript", alt: "A TypeScript particle simulation" },
  { file: "andromeda", theme: "Andromeda", language: "Python", alt: "A Python class calculating the orbit of a star" },
];

const wrap = (i: number) => (i + wallpapers.length) % wallpapers.length;

export function WallpaperGallery() {
  const [active, setActive] = useState(0);
  const [open, setOpen] = useState(false);
  const touch = useRef<number | null>(null);
  const activePrint = useRef<HTMLButtonElement>(null);
  const current = wallpapers[active];
  const step = (by: number) => setActive(index => wrap(index + by));
  return (
    <section className="showcase" aria-label="Wallpaper examples" aria-roledescription="carousel"
      onKeyDown={e => {
        if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
        e.preventDefault();
        const direction = e.key === "ArrowLeft" ? -1 : 1;
        if (e.target === activePrint.current) {
          const next = e.currentTarget.querySelector<HTMLButtonElement>(`[data-pos="${direction}"]`);
          next?.focus({ preventScroll: true });
        }
        step(direction);
      }}
    >
      <div className="prints"
        onTouchStart={e => { touch.current = e.touches[0].clientX; }}
        onTouchCancel={() => { touch.current = null; }}
        onTouchEnd={e => {
          if (touch.current === null) return;
          const movement = e.changedTouches[0].clientX - touch.current;
          if (Math.abs(movement) > 44) step(movement > 0 ? -1 : 1);
          touch.current = null;
        }}>
        {wallpapers.map(({ file, theme, alt }, index) => {
          const pos = wrap(index - active + 2) - 2;
          return (
            <button type="button" key={file} className="print" data-pos={pos} ref={pos === 0 ? activePrint : null}
              style={{ "--pos": pos, "--depth": Math.abs(pos) } as CSSProperties}
              tabIndex={pos === 0 ? 0 : -1}
              aria-label={pos === 0 ? "Enlarge " + theme + " wallpaper" : "Show " + theme + " wallpaper"}
              onClick={() => pos === 0 ? setOpen(true) : setActive(index)}>
              <Image src={"/gallery/preview-" + file + ".webp"} alt={alt + " in a " + theme + " wallpaper"} width={800} height={450}
                unoptimized loading="eager" fetchPriority={pos === 0 ? "high" : "auto"} draggable={false} />
              {pos === 0 && <span className="enlarge"><Maximize2 size={16} /></span>}
            </button>
          );
        })}
      </div>
      <div className="gallery-controls flex items-center justify-center">
        <button aria-label="Previous wallpaper" onClick={() => step(-1)}><ArrowLeft size={17} /></button>
        <span className="font-mono" aria-live="polite" aria-atomic="true">
          {current.theme} <span className="text-accent">/</span> {current.language}
        </span>
        <button aria-label="Next wallpaper" onClick={() => step(1)}><ArrowRight size={17} /></button>
      </div>
      <Modal open={open} onOpenChange={setOpen} title={current.theme + " · " + current.language}
        className="print-lightbox" returnFocus={activePrint}>
        <Image src={"/gallery/card-" + current.file + ".webp"} alt={current.alt} width={1200} height={675} unoptimized />
      </Modal>
    </section>
  );
}
