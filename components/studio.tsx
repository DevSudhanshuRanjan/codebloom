"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { ChevronDown, Download, LoaderCircle, Moon, Shuffle, Sun, HardDrive, TriangleAlert } from "lucide-react";
import * as Tooltip from "@radix-ui/react-tooltip";
import * as Popover from "@radix-ui/react-popover";
import { randomDesign } from "@/lib/design";
import { useProject } from "@/lib/history";
import { detectLanguage, tokenize } from "@/lib/syntax";
import { filenameHint, inferFilename, languageFromName } from "@/lib/files";
import { exportWallpaper, loadTypeface, type Format, type Scene } from "@/lib/wallpaper";
import { CodePanel } from "./code-panel";
import { Inspector } from "./inspector";
import { Menu, Modal, Tabs, Tip, Wordmark, type Tab } from "./ui";
import Workspace from "./workspace";

function Export({ scene, code, format, setFormat }: {
  scene: Scene; code: string; format: Format; setFormat: (format: Format) => void;
}) {
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const { width, height } = scene.design.device;
  const disabled = busy || !code.trim();
  useEffect(() => {
    if (!message) return;
    const timer = window.setTimeout(() => setMessage(""), 3500);
    return () => window.clearTimeout(timer);
  }, [message]);

  async function download(chosen: Format) {
    if (disabled) return;
    setBusy(true);
    setMessage("");
    setFormat(chosen);
    try {
      await loadTypeface(scene.design.font, code);
      const actual = await exportWallpaper(scene, chosen);
      setMessage(`${actual.toUpperCase()} · ${width} × ${height} · Download started`);
    } catch {
      setMessage("Export failed. Try a smaller size or another format.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <div className="export flex">
        <button className="primary" disabled={disabled} aria-label={"Export " + format.toUpperCase()} onClick={() => download(format)}>
          {busy ? <LoaderCircle size={16} className="animate-spin" /> : <Download size={17} />}
          Export
        </button>
        <Menu label="Download as" align="end" className="export-options" trigger={
          <button className="primary" aria-label="Export options" disabled={disabled}><ChevronDown size={15} /></button>
        }>
          <p className="px-2.5 py-2 font-mono text-xs text-secondary">{width} × {height} px</p>
          <div className="menu-rule" />
          {(["png", "jpeg", "webp"] as const).map((item) => (
            <Popover.Close asChild key={item}>
              <button className="option" onClick={() => download(item)}>
                <Download size={15} /> Export {item.toUpperCase()}
              </button>
            </Popover.Close>
          ))}
        </Menu>
      </div>
      {message && <div className="toast floating" role="status">{message}</div>}
    </>
  );
}

export default function Studio() {
  const { design, code, language, undo, redo, change, edit, filename, light, tab, format,
    status, setPreferences, clearProject } = useProject();
  const [storageOpen, setStorageOpen] = useState(false);
  const scroll = useRef<HTMLDivElement>(null);
  const detected = useMemo(() => language === "auto" ?
    languageFromName(filename || filenameHint(code) || "") ?? detectLanguage(code) : language, [code, language, filename]);
  const autoName = useMemo(() => inferFilename(code, detected), [code, detected]);
  const lines = useMemo(() => tokenize(code, detected), [code, detected]);
  const scene = useMemo(() => ({ design, lines, filename: filename || autoName, language: detected }),
    [design, lines, filename, autoName, detected]);
  const storageLabel = status === "error" ? "Save failed" : status === "loading" ? "Restoring…" : "Saved locally";
  useEffect(() => {
    document.documentElement.dataset.mode = light ? "light" : "dark";
    return () => { delete document.documentElement.dataset.mode; };
  }, [light]);

  function selectTab(next: Tab) {
    setPreferences({ tab: next });
    if (scroll.current) scroll.current.scrollTop = 0;
  }

  useEffect(() => {
    function shortcut(event: KeyboardEvent) {
      if (event.target instanceof HTMLTextAreaElement || event.target instanceof HTMLInputElement) return;
      if (!event.metaKey && !event.ctrlKey) return;
      const key = event.key.toLowerCase();
      if (key === "z" || key === "y") {
        event.preventDefault();
        if (key === "y" || event.shiftKey) redo?.();
        else undo?.();
      }
    }
    function paste(event: ClipboardEvent) {
      if (event.target instanceof HTMLTextAreaElement || event.target instanceof HTMLInputElement ||
        document.querySelector('[role="dialog"]')) return;
      const text = event.clipboardData?.getData("text/plain");
      if (!text) return;
      event.preventDefault();
      edit(text.replace(/\r\n?/g, "\n"), language, undefined, "");
      setPreferences({ tab: "Code" });
      if (scroll.current) scroll.current.scrollTop = 0;
    }
    window.addEventListener("keydown", shortcut);
    window.addEventListener("paste", paste);
    return () => {
      window.removeEventListener("keydown", shortcut);
      window.removeEventListener("paste", paste);
    };
  }, [edit, language, undo, redo, setPreferences]);

  const themeLabel = light ? "Switch to dark mode" : "Switch to light mode";

  return (
    <Tooltip.Provider delayDuration={450}>
      <div className="studio" data-mode={light ? "light" : "dark"}>
        <header className="topbar flex items-center justify-between">
          <h1><Wordmark /><span className="sr-only">Code wallpaper editor</span></h1>
          <div className="actions flex items-center">
            <button className="save-state" data-status={status} onClick={() => setStorageOpen(true)}>
              {status === "error" ? <TriangleAlert size={15} /> : <HardDrive size={15} />}{storageLabel}
            </button>
            <Tip label={themeLabel}>
              <button className="icon-button mode" aria-label={themeLabel} onClick={() => setPreferences({ light: !light })}>
                {light ? <Moon size={18} /> : <Sun size={19} />}</button>
            </Tip>
            <span className="rule" />
            <button className="secondary randomize" aria-label="Randomize" onClick={() => change(randomDesign(design))}>
              <Shuffle size={16} /><span>Randomize</span>
            </button>
            <Export scene={scene} code={code} format={format} setFormat={(format) => setPreferences({ format })} />
          </div>
        </header>
        <aside className="inspector">
          <div className="tabs-wrap"><Tabs active={tab} onChange={selectTab} /></div>
          <div className="panels" ref={scroll}>
            <div role="tabpanel" id="panel-Customize" aria-labelledby="tab-Customize" hidden={tab !== "Customize"}>
              <Inspector design={design} change={change} />
            </div>
            <div role="tabpanel" id="panel-Code" aria-labelledby="tab-Code" className="h-full" hidden={tab !== "Code"}>
              {tab === "Code" && <CodePanel {...{ code, language, detected, edit, lines, filename, autoName, storageLabel }}
                openStorage={() => setStorageOpen(true)} theme={design.theme} />}
            </div>
          </div>
        </aside>
        <Workspace {...{ code, scene, change, undo, redo }} openCode={() => selectTab("Code")} />
        {status === "error" && <button role="alert" className="save-warning" onClick={() => setStorageOpen(true)}>
          Local save failed. Check browser storage.
        </button>}
        <Modal title="Local storage" open={storageOpen} onOpenChange={setStorageOpen} className="size-modal">
          <p className="text-sm leading-relaxed text-secondary">{status === "error"
            ? "This browser couldn’t read or save the project. Check site storage permissions and available space. Copy your code before leaving."
            : "Your code and settings stay in this browser on this site. Anyone using the same browser profile can reopen them."}</p>
          <p className="mt-4 text-sm">Clearing the project removes the saved copy and resets this editor to the sample.</p>
          <div className="mt-6 flex justify-end gap-3">
            <button className="secondary" onClick={() => setStorageOpen(false)}>Cancel</button>
            <button className="secondary text-error" onClick={() => { clearProject(); setStorageOpen(false); }}>
              Clear saved project
            </button>
          </div>
        </Modal>
      </div>
    </Tooltip.Provider>
  );
}
