"use client";

import { useEffect, useEffectEvent, useRef, useState, type CSSProperties } from "react";
import * as Dialog from "@radix-ui/react-dialog";
import { Maximize, Minimize, Minus, MoveVertical, Plus, Redo2, Scan, Undo2, PanelsTopLeft, ScanText, Type } from "lucide-react";
import { switchLayout, type Design } from "@/lib/design";
import { loadTypeface, paint, type Scene } from "@/lib/wallpaper";
import { DevicePicker } from "./device-picker";
import { Tip } from "./ui";

type Props = {
  scene: Scene;
  code: string;
  change: (patch: Partial<Design>, group?: string) => void;
  undo?: () => void;
  redo?: () => void;
  openCode: () => void;
};

function Artwork({ scene, code, change, openCode }: Props) {
  const ref = useRef<HTMLCanvasElement>(null);
  const drag = useRef<{ y: number; top: number; group: string } | null>(null);
  const [error, setError] = useState(false);
  const schedule = useRef<(() => void) | null>(null);
  const { design } = scene;
  const { width, height } = design.device;
  const empty = !code.trim();
  const pan = (y: number, group: string) =>
    change({ y: design.layout === "editor" ? Math.min(0, y) : y }, group);

  const renderFrame = useEffectEvent((el: HTMLCanvasElement, final: boolean) => {
    try {
      if (!el.clientWidth) return;
      const ratio = Math.min((final ? 2450 : 1200) / Math.max(width, height),
        el.clientWidth * (final ? Math.max(2, window.devicePixelRatio) : 1) / width);
      const w = Math.max(1, Math.round(width * ratio)), h = Math.max(1, Math.round(height * ratio));
      if (el.width !== w || el.height !== h) {
        el.width = w;
        el.height = h;
      }
      paint(el, scene);
      setError(false);
    } catch {
      setError(true);
    }
  });

  // Keep a single frame in flight through a continuous drag, then sharpen
  // once movement stops. Every frame reads the latest committed settings.
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    let raf = 0;
    let timer = 0;
    const update = () => {
      if (!raf) raf = requestAnimationFrame(() => {
        raf = 0;
        renderFrame(el, false);
      });
      window.clearTimeout(timer);
      timer = window.setTimeout(() => renderFrame(el, true), 130);
    };
    schedule.current = update;
    const observer = new ResizeObserver(update);
    observer.observe(el);
    return () => {
      schedule.current = null;
      observer.disconnect();
      cancelAnimationFrame(raf);
      window.clearTimeout(timer);
    };
  }, []);

  useEffect(() => { schedule.current?.(); }, [scene]);
  useEffect(() => {
    let disposed = false;
    loadTypeface(design.font, code).then(() => {
      if (!disposed) schedule.current?.();
    }).catch(() => undefined);
    return () => { disposed = true; };
  }, [design.font, code]);

  return (
    <div className="artwork" data-layout={design.layout} style={{ aspectRatio: width / height }}>
      <canvas ref={ref} tabIndex={empty ? -1 : 0} className="size-full"
        aria-label={`Wallpaper preview, ${design.layout === "editor" ? scene.filename : "close-up"}. Drag vertically or use the up and down arrow keys to reposition the code.`}
        onPointerDown={(e) => {
          if (e.button !== 0 || empty) return;
          e.currentTarget.setPointerCapture(e.pointerId);
          drag.current = { y: e.clientY, top: design.y, group: "pan-" + e.timeStamp };
        }}
        onPointerMove={(e) => {
          const origin = drag.current;
          if (!origin || !e.currentTarget.hasPointerCapture(e.pointerId)) return;
          const y = origin.top + (e.clientY - origin.y) / e.currentTarget.clientHeight;
          pan(y, origin.group);
        }}
        onLostPointerCapture={() => { drag.current = null; }}
        onDoubleClick={() => change({ y: 0 })}
        onKeyDown={(e) => {
          const step = e.shiftKey ? .075 : .015;
          const { y } = design;
          if (e.key === "ArrowUp") pan(y - step, "nudge");
          else if (e.key === "ArrowDown") pan(y + step, "nudge");
          else return;
          e.preventDefault();
        }}
      />
      {(empty || error) && (
        <div className="empty absolute inset-0 flex flex-col items-center justify-center gap-4">
          {error ? <p>Couldn’t render this size. Try a smaller one.</p> :
            <button className="primary" onClick={openCode}>Add your code</button>}
        </div>
      )}
    </div>
  );
}

function SizeControl({ label, value, set }: {
  label: "Editor" | "Text" | "Zoom"; value: number; set: (value: number) => void;
}) {
  const isText = label === "Text";
  const Icon = isText ? Type : PanelsTopLeft;
  const smaller = isText ? "Decrease text size" : "Zoom out";
  const larger = isText ? "Increase text size" : "Zoom in";
  const reset = isText ? "Reset text size" : "Reset zoom";
  return (
    <div className="size-control flex items-center" role="group" aria-label={label + " size"}>
      {label !== "Zoom" && (
        <span className="size-label text-secondary" aria-hidden="true"><Icon size={15} /><span>{label}</span></span>
      )}
      <Tip label={label === "Editor" ? "Decrease editor size" : smaller}>
        <button className="icon-button" aria-label={smaller} disabled={value <= 20}
          onClick={() => set(Math.max(20, value - 10))}><Minus size={16} /></button>
      </Tip>
      <Tip label={reset + " to 100%"}>
        <button className="zoom font-mono" aria-label={reset} onClick={() => set(100)}>{value}%</button>
      </Tip>
      <Tip label={label === "Editor" ? "Increase editor size" : larger}>
        <button className="icon-button" aria-label={larger} disabled={value >= 300}
          onClick={() => set(Math.min(300, value + 10))}><Plus size={16} /></button>
      </Tip>
    </div>
  );
}

export default function Workspace(props: Props) {
  const { scene: { design }, change, undo, redo } = props;
  const [expanded, setExpanded] = useState(false);
  const { device, zoom, textZoom } = design;
  const editor = design.layout === "editor";
  const style = { "--ratio": device.width / device.height } as CSSProperties;

  return (
    <main className="workspace" aria-label="Wallpaper studio">
      <div className="art-space">
        <div className="composition" style={style}>
          <div className="art-header flex items-center justify-between">
            <div className="flex min-w-0 items-center gap-2.5">
              <DevicePicker device={device} select={(device) => change({ device, y: 0 })} />
              <div role="group" className="layout-switch" aria-label="Wallpaper layout">
                {(["editor", "closeup"] as const).map((type) => {
                  const title = type === "editor" ? "Editor" : "Close-up";
                  return (
                    <Tip label={title} key={type}>
                      <button aria-label={title} aria-pressed={design.layout === type}
                        onClick={() => { if (design.layout !== type) change(switchLayout(design)); }}>
                        {type === "editor" ? <PanelsTopLeft size={16} /> : <ScanText size={16} />}
                        <span>{title}</span>
                      </button>
                    </Tip>
                  );
                })}
              </div>
            </div>
            <div className="history flex items-center">
              <Tip label="Undo (Ctrl Z)">
                <button className="icon-button" aria-label="Undo" disabled={!undo} onClick={undo}><Undo2 size={18} /></button>
              </Tip>
              <Tip label="Redo (Ctrl Shift Z)">
                <button className="icon-button" aria-label="Redo" disabled={!redo} onClick={redo}><Redo2 size={18} /></button>
              </Tip>
            </div>
          </div>
          <div className="art-frame">
            <Artwork {...props} />
          </div>
          <div className="art-footer flex items-center justify-center">
            <div className="dock flex items-center" data-editor={editor}>
              <SizeControl label={editor ? "Editor" : "Zoom"} value={zoom} set={zoom => change({ zoom })} />
              {editor && <>
                <span className="rule" />
                <SizeControl label="Text" value={textZoom} set={textZoom => change({ textZoom })} />
              </>}
              <span className="rule" />
              <Tip label="Reset framing">
                <button className="icon-button" aria-label="Reset framing"
                  onClick={() => change({ zoom: 100, y: 0, ...(editor && { textZoom: 100 }) })}>
                  <Scan size={17} />
                </button>
              </Tip>
              <Tip label="Full screen">
                <button className="icon-button" aria-label="Full screen" onClick={() => setExpanded(true)}>
                  <Maximize size={16} />
                </button>
              </Tip>
            </div>
            <span className="drag-hint flex items-center gap-2"><MoveVertical size={14} /> Drag up or down</span>
          </div>
        </div>
      </div>
      <Dialog.Root open={expanded} onOpenChange={setExpanded}>
        <Dialog.Portal>
          <Dialog.Content aria-describedby={undefined} className="fullscreen" style={style}>
            <Dialog.Title className="sr-only">Full screen preview</Dialog.Title>
            <div className="art-frame">
              <Artwork {...props} openCode={() => { setExpanded(false); props.openCode(); }} />
            </div>
            <Dialog.Close className="icon-button" aria-label="Exit full screen"><Minimize size={18} /></Dialog.Close>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
    </main>
  );
}
