import { useEffect, useReducer } from "react";
import { defaultDesign, sample, type Design, restoreDesign } from "./design";
import { languages } from "./syntax";
import type { Format } from "./wallpaper";
import type { Tab } from "../components/ui";

type Project = { code: string; language: string; design: Design; filename: string };
type Preferences = { light: boolean; tab: Tab; format: Format };
const key = "coding-wallpaper.project.v1";
const initial: Project = { code: sample, language: "auto", design: defaultDesign, filename: "" };
const defaults: Preferences = { light: false, tab: "Customize", format: "png" };

type Timeline = {
  changed: boolean;
  preferences: Preferences;
  status: "loading" | "saved" | "error";
  current: Project;
  past: Project[];
  future: Project[];
  group?: string;
  last: number;
};

type Action =
  | { type: "restore"; current: Project; preferences: Preferences; failed?: boolean }
  | { type: "status"; status: Timeline["status"] }
  | { type: "preferences"; patch: Partial<Preferences> }
  | { type: "undo" }
  | { type: "redo" }
  | { type: "patch"; patch: Partial<Design>; group?: string; time: number }
  | { type: "edit"; code: string; language: string; filename?: string; group?: string; time: number };

function reducer(state: Timeline, action: Action): Timeline {
  const { past, current, future } = state;
  if (action.type === "restore") {
    return { changed: false, current: action.current, preferences: action.preferences, past: [], future: [],
      status: action.failed ? "error" : "saved", last: 0 };
  }
  if (action.type === "status") return { ...state, status: action.status };
  if (action.type === "preferences") return { ...state, changed: true, preferences: { ...state.preferences, ...action.patch } };
  if (action.type === "undo") {
    if (!past.length) return state;
    return { ...state, group: undefined, past: past.slice(0, -1), current: past[past.length - 1], future: [current, ...future], last: 0 };
  }
  if (action.type === "redo") {
    if (!future.length) return state;
    return { ...state, group: undefined, past: [...past, current], current: future[0], future: future.slice(1), last: 0 };
  }
  const next = { ...current };
  if (action.type === "patch") {
    if (Object.entries(action.patch).every(([key, value]) => current.design[key as keyof Design] === value)) return state;
    next.design = { ...current.design, ...action.patch };
  } else {
    next.filename = action.filename ?? current.filename;
    if (action.code === current.code && action.language === current.language && next.filename === current.filename) return state;
    next.code = action.code;
    next.language = action.language;
    if (current.code !== action.code && action.group !== "typing") {
      next.design = { ...current.design, y: 0, alternate: { ...current.design.alternate, y: 0 } };
    }
  }
  const merge = action.group && state.group === action.group && action.time - state.last < 650;
  return {
    ...state, changed: true, current: next, group: action.group, last: action.time, future: [],
    past: merge ? past : [...past.slice(-79), current],
  };
}

export function useProject() {
  const [history, dispatch] = useReducer(reducer, {
    past: [], future: [], last: 0,
    changed: false, current: initial, preferences: defaults, status: "loading",
  });
  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(key);
      const saved = raw ? JSON.parse(raw) : null;
      if (saved && typeof saved.code !== "string") throw new Error("Invalid project");
      const current: Project = saved ? {
        code: saved.code,
        language: languages.some(({ id }) => id === saved.language) ? saved.language : "auto",
        filename: typeof saved.filename === "string" ? saved.filename.slice(0, 100) : "",
        design: restoreDesign(saved.design),
      } : initial;
      const preferences: Preferences = saved ? {
        light: saved.light === true,
        tab: saved.tab === "Code" ? "Code" : "Customize",
        format: ["png", "webp", "jpeg"].includes(saved.format) ? saved.format : "png",
      } : defaults;
      dispatch({ type: "restore", current, preferences });
    } catch {
      dispatch({ type: "restore", current: initial, preferences: defaults, failed: true });
    }
  }, []);

  // Wait for hydration and never persist the undo stack or an earlier snippet.
  const { current, preferences, status, changed } = history;
  useEffect(() => {
    if (!changed) return;
    try {
      window.localStorage.setItem(key, JSON.stringify({ ...current, ...preferences }));
      if (status !== "saved") dispatch({ type: "status", status: "saved" });
    } catch {
      if (status !== "error") dispatch({ type: "status", status: "error" });
    }
  }, [current, preferences, status, changed]);

  function clearProject() {
    try {
      window.localStorage.removeItem(key);
      dispatch({ type: "restore", current: initial, preferences: defaults });
    } catch {
      dispatch({ type: "status", status: "error" });
    }
  }

  return {
    ...current, ...preferences, status, clearProject,
    setPreferences: (patch: Partial<Preferences>) => dispatch({ type: "preferences", patch }),
    undo: history.past.length ? () => dispatch({ type: "undo" }) : undefined,
    redo: history.future.length ? () => dispatch({ type: "redo" }) : undefined,
    change: (patch: Partial<Design>, group?: string) => dispatch({ type: "patch", patch, group, time: Date.now() }),
    edit: (code: string, language: string, group?: string, filename?: string) =>
      dispatch({ type: "edit", code, language, group, filename, time: Date.now() }),
  };
}
