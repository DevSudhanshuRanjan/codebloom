"use client";

import { useEffect, useRef, useState, type ReactElement, type ReactNode, type RefObject } from "react";
import { motion, useReducedMotion } from "motion/react";
import Link from "next/link";
import { Check, ChevronDown, CodeXml, SlidersHorizontal, X } from "lucide-react";
import * as Tooltip from "@radix-ui/react-tooltip";
import * as Dialog from "@radix-ui/react-dialog";
import * as Popover from "@radix-ui/react-popover";

export function Tip({ label, children }: { label: string; children: ReactElement }) {
  return (
    <Tooltip.Root>
      <Tooltip.Trigger asChild>{children}</Tooltip.Trigger>
      <Tooltip.Portal>
        <Tooltip.Content className="tooltip" sideOffset={7} collisionPadding={8}>
          {label}
        </Tooltip.Content>
      </Tooltip.Portal>
    </Tooltip.Root>
  );
}

export function Menu({ trigger, children, label, align = "start", className = "" }: {
  trigger: ReactElement; children: ReactNode; label: string; align?: "start" | "end"; className?: string;
}) {
  return (
    <Popover.Root>
      <Popover.Trigger asChild>{trigger}</Popover.Trigger>
      <Popover.Portal>
        <Popover.Content className={`floating menu ${className}`} sideOffset={9} collisionPadding={12} align={align} aria-label={label}>
          {children}
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}

export function Option({ selected, onClick, children }: {
  selected: boolean; onClick: () => void; children: ReactNode;
}) {
  return (
    <Popover.Close asChild>
      <button className="option" aria-pressed={selected} onClick={onClick}>
        {children}{selected && <Check size={15} className="ml-auto shrink-0 text-accent" />}
      </button>
    </Popover.Close>
  );
}

export function Picker({ label, icon, value, children }: {
  label: string; icon?: ReactNode; value: string; children: ReactNode;
}) {
  return (
    <Menu label={label} className="picker-options" trigger={
      <button className="field flex w-full items-center gap-2.5" aria-label={label + ": " + value}>
        {icon}{value}<ChevronDown className="ml-auto text-secondary" size={15} />
      </button>
    }>{children}</Menu>
  );
}

export function Modal({ open, onOpenChange, children, title, className = "", returnFocus }: {
  open: boolean; onOpenChange: (value: boolean) => void; children: ReactNode; title: string; className?: string;
  returnFocus?: RefObject<HTMLElement | null>;
}) {
  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="modal-overlay" />
        <Dialog.Content aria-describedby={undefined} className={`floating modal ${className}`}
          onCloseAutoFocus={event => {
            if (!returnFocus?.current) return;
            event.preventDefault();
            returnFocus.current.focus({ preventScroll: true });
          }}>
          <div className="mb-5 flex items-center justify-between">
            <Dialog.Title className="text-lg font-semibold tracking-tight">{title}</Dialog.Title>
            <Dialog.Close className="icon-button" aria-label="Close"><X size={18} /></Dialog.Close>
          </div>
          {children}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

// Aceternity UI Animated Tabs, adapted for two controlled inspector panels.
// https://ui.aceternity.com/components/tabs
const tabs = [
  { title: "Customize", icon: SlidersHorizontal },
  { title: "Code", icon: CodeXml },
] as const;

export type Tab = typeof tabs[number]["title"];

export function Tabs({ active, onChange }: { active: Tab; onChange: (tab: Tab) => void }) {
  const reduced = useReducedMotion();
  return (
    <div role="tablist" aria-label="Wallpaper settings" className="tabs flex">
      {tabs.map(({ title, icon: Icon }) => (
        <button role="tab" key={title} id={`tab-${title}`} aria-controls={`panel-${title}`}
          tabIndex={active === title ? 0 : -1} aria-selected={active === title}
          onClick={() => onChange(title)} className="relative flex-1"
          onKeyDown={(e) => {
            if (!["ArrowLeft", "ArrowRight", "End", "Home"].includes(e.key)) return;
            e.preventDefault();
            const target = e.key === "Home" ? "Customize" : e.key === "End" ? "Code" : title === "Code" ? "Customize" : "Code";
            onChange(target);
            document.getElementById("tab-" + target)?.focus();
          }}>
          {active === title && (
            <motion.div layoutId="clickedbutton" className="tab-highlight absolute inset-0"
              transition={reduced ? { duration: 0 } : { type: "spring", bounce: 0.1, duration: 0.35 }} />
          )}
          <span className="relative flex items-center justify-center gap-2">
            <Icon size={16} />{title}
          </span>
        </button>
      ))}
    </div>
  );
}

// React Bits Decrypted Text. Only the sequential hover effect is needed here.
// https://reactbits.dev/text-animations/decrypted-text • public/licenses/react-bits.md
const brand = "Codebloom";
const glyphs = "01<>_{}/*#";

export function Wordmark() {
  const [shown, setShown] = useState(brand);
  const timer = useRef<ReturnType<typeof setInterval> | undefined>(undefined);
  const reduced = useReducedMotion();
  useEffect(() => () => clearInterval(timer.current), []);
  const startRun = () => {
    if (reduced) return;
    let step = 0;
    clearInterval(timer.current);
    timer.current = setInterval(() => {
      step += 2;
      setShown(Array.from(brand, (char, index) => index < step || char === " " ? char
        : glyphs[Math.floor(Math.random() * glyphs.length)]).join(""));
      if (step >= brand.length) clearInterval(timer.current);
    }, 36);
  };
  return (
    <Link href="/" className="brand flex items-center" onMouseEnter={startRun} aria-label="Codebloom home">
      <svg viewBox="0 0 40 40" aria-hidden="true" fill="currentColor">
        {Array.from({ length: 10 }, (_, i) => (
          <path key={i} transform={`rotate(${36 * i} 20 20)`} d="M18 15 20 2Q20.4 0 23 0L26 1 21 15Z"/>
        ))}
      </svg>
      <span className="sr-only">{brand}</span>
      <motion.span aria-hidden="true" className="whitespace-pre">
        {Array.from(brand, (char, i) => shown[i] === char ? char : (
          <span className="relative inline-block" key={i}>
            <span className="invisible">{char}</span>
            <span className="absolute left-1/2 -translate-x-1/2 text-accent">{shown[i]}</span>
          </span>
        ))}
      </motion.span>
    </Link>
  );
}
