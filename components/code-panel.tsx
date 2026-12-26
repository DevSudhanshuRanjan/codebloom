"use client";

import { useRef, useState } from "react";
import { ArrowUpRight, ChevronsLeftRight, Eraser, FileCode2, FolderOpen, HardDrive, RotateCcw } from "lucide-react";
import { languages, type Token } from "@/lib/syntax";
import { getTheme, sample } from "@/lib/design";
import { Modal, Option, Picker, Tip } from "./ui";

type Props = {
  code: string;
  language: string;
  detected: string;
  theme: string;
  filename: string;
  autoName: string;
  storageLabel: string;
  openStorage: () => void;
  lines: Token[][];
  edit: (code: string, language: string, group?: string, filename?: string) => void;
};

function Editor({ code, language, theme, lines, edit }: Props) {
  const preview = useRef<HTMLPreElement>(null);
  const { ink, background } = getTheme(theme);
  // Large snippets are still editable, without thousands of overlay elements.
  const colored = code.length <= 18000 && lines.length <= 500;
  return (
    <div className="source" style={{ background, color: ink.plain }}>
      {colored && (
        <pre aria-hidden="true" ref={preview}>
          {lines.map((line, i) => (
            <span key={i}>{line.map(({ text, kind }, j) => (
              <span key={j} style={{ color: ink[kind] }}>{text}</span>
            ))}{"\n"}</span>
          ))}
        </pre>
      )}
      <textarea
        aria-label="Your code" value={code} wrap="soft" placeholder="Paste or type your code…"
        autoComplete="off" spellCheck={false} autoCapitalize="off" autoCorrect="off"
        style={{ color: colored ? "transparent" : ink.plain, caretColor: ink.plain }}
        onChange={(e) => edit(e.target.value, language, "typing")}
        onPaste={(e) => {
          const { selectionStart, selectionEnd } = e.currentTarget;
          if (code === sample || (selectionStart === 0 && selectionEnd === code.length)) {
            e.preventDefault();
            edit(e.clipboardData.getData("text/plain").replace(/\r\n?/g, "\n"), language, undefined, "");
          }
        }}
        onScroll={(e) => {
          if (preview.current) {
            preview.current.scrollTop = e.currentTarget.scrollTop;
            preview.current.scrollLeft = e.currentTarget.scrollLeft;
          }
        }}
      />
    </div>
  );
}

export function CodePanel(props: Props) {
  const { edit, code, language, detected, lines, filename, autoName } = props;
  const [expanded, setExpanded] = useState(false);
  const [readError, setReadError] = useState("");
  const picker = useRef<HTMLInputElement>(null);
  const name = languages.find((item) => item.id === detected)?.name;
  const title = language === "auto" ? "Auto" + (code ? " · " + name : "") : name!;
  return (
    <div className="code-panel flex flex-col">
      <section className="group-section">
        <div className="group-heading">
          <h2>File name</h2>
          <button className="text-button" onClick={() => picker.current?.click()}>
            <FolderOpen size={14} /> Open file
          </button>
          <input ref={picker} hidden type="file" aria-label="Open source file" onChange={async (e) => {
            const file = e.target.files?.[0];
            e.target.value = "";
            if (!file) return;
            try {
              const source = await file.text();
              if (source.includes("\0")) throw new Error("Binary file");
              edit(source.replace(/\r\n?/g, "\n"), "auto", undefined, file.name.slice(0, 100));
              setReadError("");
            } catch {
              setReadError("Couldn’t read this file. Choose a plain-text source file.");
            }
          }} />
        </div>
        <div className="field filename flex items-center gap-2">
          <FileCode2 className="text-secondary" size={16} />
          <input aria-label="File name" maxLength={100} spellCheck={false} autoComplete="off"
            className="min-w-0 flex-1 outline-none" placeholder={autoName} value={filename}
            onChange={(e) => edit(code, language, "filename", e.target.value.replace(/[\\/]/g, ""))} />
          {filename ? <button className="text-button" onClick={() => edit(code, language, undefined, "")}>Use auto</button>
            : <span className="text-xs text-secondary">Auto</span>}
        </div>
        {readError && <p role="alert" className="mt-2 text-xs text-error">{readError}</p>}
        <div className="mt-5" />
        <div className="group-heading"><h2>Language</h2></div>
        <Picker label="Language" value={title} icon={<ChevronsLeftRight size={16} className="text-secondary" />}>
          <Option selected={language === "auto"} onClick={() => edit(code, "auto")}>Auto-detect</Option>
          {languages.map(({ id, name }) =>
            <Option key={id} selected={language === id} onClick={() => edit(code, id)}>{name}</Option>
          )}
        </Picker>
      </section>
      <section className="group-section flex flex-1 flex-col">
        <div className="group-heading">
          <h2>Source code</h2>
          <div className="flex items-center">
            <Tip label="Clear code"><button aria-label="Clear code" className="icon-button" disabled={!code}
              onClick={() => edit("", language, undefined, "")}><Eraser size={16} /></button></Tip>
            <Tip label="Expand editor"><button aria-label="Expand editor" className="icon-button -mr-2"
              onClick={() => setExpanded(true)}><ArrowUpRight size={18} /></button></Tip>
          </div>
        </div>
        <Editor {...props} />
        <div className="mt-3 flex items-center justify-between">
          <span className="font-mono text-xs text-secondary">{code ? lines.length : 0} lines</span>
          <button className="text-button gap-1.5" onClick={() => edit(sample, "auto", undefined, "")}>
            <RotateCcw size={13} /> Load sample
          </button>
        </div>
        {code.length > 65536 && (
          <p className="mt-4 text-xs text-secondary">
            Syntax colors cover the first 65,536 characters. Paste a shorter selection to highlight a different section.
          </p>
        )}
        <button className="text-button mt-5 self-start" onClick={props.openStorage}>
          <HardDrive size={14} /> {props.storageLabel} · Manage
        </button>
      </section>
      <Modal title="Source code" open={expanded} onOpenChange={setExpanded} className="source-modal">
        <Editor {...props} />
        <div className="mt-4 flex items-center justify-between">
          <span className="font-mono text-xs text-secondary">{title} · {code ? lines.length : 0} lines</span>
          <button className="primary" onClick={() => setExpanded(false)}>Done</button>
        </div>
      </Modal>
    </div>
  );
}
