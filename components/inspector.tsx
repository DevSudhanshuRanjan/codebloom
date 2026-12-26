"use client";

import { useId, useState, type CSSProperties, type ReactNode } from "react";
import {
  Blend, Check, ChevronRight, Grid3x3, MoveVertical, Rotate3d, RotateCcw,
  SunMedium, Type, type LucideIcon,
} from "lucide-react";
import { defaultEffects, editorEffects, fonts, getTheme, themes, type Design, type Theme } from "@/lib/design";
import { Modal, Option, Picker, Tip } from "./ui";

type Change = (patch: Partial<Design>, group?: string) => void;

function Palette({ theme, selected, choose }: { theme: Theme; selected: boolean; choose: () => void }) {
  return (
    <button className="palette" aria-pressed={selected} onClick={choose}>
      <span className="flex w-full items-center justify-between gap-1">
        {theme.name}
        {selected && <Check size={15} strokeWidth={2.6} className="text-accent" />}
      </span>
      <span aria-hidden className="flex gap-[5px]">
        {theme.swatches.map((color, i) => <span className="swatch" key={i} style={{ backgroundColor: color }} />)}
      </span>
    </button>
  );
}

function ThemePicker({ value, select }: { value: string; select: (name: string) => void }) {
  const [open, setOpen] = useState(false);
  const visible = themes.slice(0, 6);
  if (!visible.some((t) => t.name === value)) visible[5] = getTheme(value);

  function card(theme: Theme) {
    return (
      <Palette key={theme.name} theme={theme} selected={theme.name === value}
        choose={() => { select(theme.name); setOpen(false); }} />
    );
  }

  return (
    <section className="group-section">
      <div className="group-heading">
        <h2>Color theme</h2>
        <button className="text-button -mr-1" onClick={() => setOpen(true)}>
          View all <ChevronRight size={14} />
        </button>
      </div>
      <div className="theme-grid grid grid-cols-2 gap-2.5">{visible.map(card)}</div>
      <Modal open={open} onOpenChange={setOpen} title="Color themes">
        <div className="theme-grid grid grid-cols-2 gap-2.5 sm:grid-cols-3">{themes.map(card)}</div>
      </Modal>
    </section>
  );
}

export function Slider({ label, icon: Icon, value, min = 0, max = 100, unit = "%", onChange }: {
  label: string; icon: LucideIcon; value: number; min?: number; max?: number;
  unit?: string; onChange: (value: number) => void;
}) {
  const id = useId();
  const [draft, setDraft] = useState<string | null>(null);
  return (
    <div className="slider">
      <span className="flex w-full items-center gap-2.5">
        <Icon size={16} className="text-secondary" /><label htmlFor={id}>{label}</label>
        <input type="text" aria-label={label + " value"} inputMode={min < 0 ? "text" : "numeric"}
          className="value ml-auto font-mono" value={draft ?? value + unit}
          onFocus={(e) => { setDraft(String(value)); e.currentTarget.select(); }}
          onChange={(e) => setDraft(e.currentTarget.value)}
          onBlur={(e) => {
            const raw = e.currentTarget.value.trim().replace(/[°%]$/, "");
            if (raw && Number.isFinite(Number(raw))) {
              onChange(Math.min(max, Math.max(min, Math.round(Number(raw)))));
            }
            setDraft(null);
          }}
          onKeyDown={(e) => {
            if (e.key === "Enter") e.currentTarget.blur();
            if (e.key === "Escape") {
              e.currentTarget.value = String(value);
              e.currentTarget.blur();
            }
          }}
        />
      </span>
      <input id={id} type="range" aria-label={label} min={min} max={max} value={value}
        aria-valuetext={value + unit}
        style={{ "--progress": (value - min) / (max - min) * 100 + "%" } as CSSProperties}
        onChange={(e) => onChange(e.currentTarget.valueAsNumber)} />
    </div>
  );
}

function Switch({ checked, onChange, children }: { checked: boolean; onChange: () => void; children: ReactNode }) {
  return (
    <button className="switch flex w-full items-center justify-between" role="switch" aria-checked={checked} onClick={onChange}>
      {children}
      <span className="track"><span /></span>
    </button>
  );
}

export function Inspector({ design, change }: { design: Design; change: Change }) {
  return (
    <>
      <ThemePicker value={design.theme} select={(theme) => change({ theme })} />
      <section className="group-section">
        <div className="group-heading">
          <h2>Effects</h2>
          <Tip label="Reset effects">
            <button className="icon-button reset" aria-label="Reset effects" onClick={() => change(design.layout === "editor" ? editorEffects : defaultEffects)}>
              <RotateCcw size={15} />
            </button>
          </Tip>
        </div>
        <div className="effect-list">
          <Slider icon={Rotate3d} label="Tilt" unit="°" min={-45} max={45}
            value={design.tilt} onChange={(tilt) => change({ tilt }, "tilt")} />
          <Slider icon={Blend} label="Depth blur" value={design.blur} onChange={(blur) => change({ blur }, "blur")} />
          <Slider icon={SunMedium} label="Glow" value={design.glow} onChange={(glow) => change({ glow }, "glow")} />
          <Slider icon={Grid3x3} label="Grain" value={design.grain} onChange={(grain) => change({ grain }, "grain")} />
        </div>
      </section>
      <section className="group-section">
        <div className="group-heading"><h2>Typography</h2></div>
        <div className="flex flex-col gap-4">
          <Picker label="Font" icon={<Type size={16} className="text-secondary" />} value={design.font}>
            {(Object.keys(fonts) as Design["font"][]).map((font) => (
              <Option key={font} selected={design.font === font} onClick={() => change({ font })}>
                <span style={{ fontFamily: fonts[font] }}>{font}</span>
              </Option>
            ))}
          </Picker>
          <Slider icon={MoveVertical} label="Line height" value={design.lineHeight}
            min={100} max={210} onChange={(lineHeight) => change({ lineHeight }, "lineHeight")} />
          <Switch checked={design.showNumbers} onChange={() => change({ showNumbers: !design.showNumbers })}>Line numbers</Switch>
          {design.layout === "editor" && (
            <>
              <Switch checked={design.fitWidth} onChange={() => change({ fitWidth: !design.fitWidth })}>Fit width</Switch>
              <Switch checked={design.wordWrap} onChange={() => change({ wordWrap: !design.wordWrap })}>Word wrap</Switch>
            </>
          )}
          <Switch checked={design.perspective} onChange={() => change({ perspective: !design.perspective })}>Perspective</Switch>
        </div>
      </section>
    </>
  );
}
