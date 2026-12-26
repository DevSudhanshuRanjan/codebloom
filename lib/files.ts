// Only the active file contains source. The siblings are visual context for the wallpaper.
const defaults: Record<string, string> = {
  bash: "build.sh", c: "main.c", cpp: "main.cpp", csharp: "Program.cs", css: "styles.css",
  dart: "main.dart", diff: "changes.diff", go: "main.go", graphql: "schema.graphql",
  html: "index.html", java: "Main.java", javascript: "home.js", json: "data.json",
  kotlin: "Main.kt", lua: "main.lua", markdown: "README.md", objectivec: "main.m",
  php: "index.php", python: "main.py", r: "analysis.R", ruby: "app.rb", rust: "main.rs",
  scss: "styles.scss", sql: "query.sql", swift: "ContentView.swift", typescript: "home.ts",
  xml: "layout.xml", yaml: "config.yml", plaintext: "notes.txt",
};

export function languageFromName(name: string) {
  const ext = name.split(".").pop()?.toLowerCase();
  if (!name.includes(".") || !ext) return undefined;
  const aliases: Record<string, string> = {
    mjs: "javascript", cjs: "javascript", jsx: "javascript", tsx: "typescript", mts: "typescript",
    h: "c", hpp: "cpp", cc: "cpp", bash: "bash", zsh: "bash", pyw: "python",
    yaml: "yaml", svg: "xml", htm: "html", gql: "graphql", markdown: "markdown",
  };
  if (Object.hasOwn(aliases, ext)) return aliases[ext];
  return Object.keys(defaults).find((key) => defaults[key].toLowerCase().endsWith("." + ext));
}

export function filenameHint(code: string) {
  // Require a leading comment, so import paths and quoted names never hijack the title.
  const hint = code.slice(0, 512).match(/^\s*(?:\/\/|#|\/\*+|<!--|--)\s*(?:(?:file(?:name)?|path)\s*[:=]\s*)?(?:[.\w@-]+[\\/])*([\w@.-]+\.[\w]+)\s*(?:\*\/|-->)?\s*$/im);
  return hint?.[1];
}

export function inferFilename(code: string, language: string) {
  const hint = filenameHint(code);
  if (hint && (!languageFromName(hint) || languageFromName(hint) === language)) return hint;
  const source = code.slice(0, 8192);
  const fallback = defaults[language] ?? defaults.plaintext;
  if (language === "javascript" || language === "typescript") {
    const jsx = /(?:return\s*\(?\s*|=>\s*\(?\s*|=\s*)<(?:[A-Za-z][\w.:-]*(?:[\s/>])|>)/.test(source);
    const component = source.match(/\bexport\s+default\s+(?:(?:async\s+)?function\s+|class\s+)?([A-Za-z_$][\w$]*)\b/)?.[1]
      ?? source.match(/\b(?:export\s+)?(?:class|function|const)\s+([A-Z][a-zA-Z0-9_]*)\b/)?.[1]
      ?? source.match(/\bexport\s+(?:async\s+)?(?:function|const)\s+(\w+)/)?.[1];
    const stem = component && !["async", "function", "class"].includes(component) ? component : "home";
    return stem + (language === "typescript" ? ".ts" : ".js") + (jsx ? "x" : "");
  }
  if (/^(java|csharp|kotlin|dart|swift|cpp|objectivec)$/.test(language)) {
    const name = source.match(/\b(?:class|struct|enum|interface|object)\s+([A-Za-z_]\w*)/)?.[1];
    if (name) return name + fallback.slice(fallback.lastIndexOf("."));
  }
  if (language === "python" || language === "ruby") {
    const name = source.match(/^(?:class|def|async def)\s+([A-Za-z_]\w*)/m)?.[1];
    if (name && name !== "__init__") return name.replace(/([a-z0-9])([A-Z])/g, "$1_$2").toLowerCase()
      + (language === "python" ? ".py" : ".rb");
  }
  if (language === "json" && /"scripts"\s*:|"dependencies"\s*:/.test(source)) return "package.json";
  return fallback;
}

export function editorFiles(active: string, language: string) {
  const ext = active.includes(".") ? active.split(".").pop()! : "txt";
  const web = /^(javascript|typescript|html|css|scss)$/.test(language);
  const codeExt = language === "typescript" ? "ts" : "js";
  const siblings: Record<string, string[]> = {
    python: ["main.py", "models.py", "utils.py", "config.py", "test_app.py"],
    java: ["Main.java", "User.java", "Service.java", "Config.java"],
    csharp: ["Program.cs", "User.cs", "Services.cs", "Settings.cs"],
    go: ["main.go", "server.go", "routes.go", "config.go"],
    rust: ["main.rs", "lib.rs", "config.rs", "utils.rs"],
    sql: ["schema.sql", "users.sql", "queries.sql", "seed.sql"],
    html: ["index.html", "styles.css", "app.js", "about.html"],
    css: ["index.html", "styles.css", "layout.css", "app.js"],
    scss: ["index.html", "styles.scss", "_colors.scss", "app.js"],
    markdown: ["README.md", "setup.md", "api.md", "guide.md"],
    json: ["settings.json", "package.json", "data.json", "config.json"],
  };
  const names = siblings[language] ?? (web
    ? ["index." + codeExt, "App." + ext, "styles.css", "utils." + codeExt, "config." + codeExt]
    : ["main", "app", "utils", "config", "models"].map((base) => base + "." + ext));
  const others = names.filter((name) => name.toLowerCase() !== active.toLowerCase());
  const files = [others[0], active, ...others.slice(1)];
  const extra = web ? ["package.json", "package-lock.json", "vite.config." + codeExt]
    : language === "python" ? ["requirements.txt", "pyproject.toml"]
    : language === "rust" ? ["Cargo.toml", "Cargo.lock"] : language === "go" ? ["go.mod", "go.sum"] : [];
  return {
    active, files, web,
    root: [".gitignore", ...extra, "README.md"].filter((file) => !files.includes(file)),
  };
}
