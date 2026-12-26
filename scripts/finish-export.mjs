import { copyFileSync, existsSync, readdirSync, readFileSync } from "node:fs";
import { join, sep } from "node:path";
import assert from "node:assert/strict";

// Next 16.5 exports nested segment paths with backslashes on Windows.
// The browser requests the same dot-separated filename as a Linux build.
if (process.platform === "win32") {
  for (const file of readdirSync("out", { recursive: true })) {
    if (!file.endsWith(".txt")) continue;
    const parts = file.split(sep);
    const start = parts.findIndex(part => part.startsWith("__next."));
    if (start < 0 || start === parts.length - 1) continue;
    const target = join("out", ...parts.slice(0, start), parts.slice(start).join("."));
    if (!existsSync(target)) copyFileSync(join("out", file), target);
  }
}

// Fail a deployment if the exported HTML, sitemap and robots.txt disagree.
const read = path => readFileSync(join("out", path), "utf8");
const sitemap = read("sitemap.xml");
const origin = new URL(process.env.SITE_URL || process.env.URL || "https://codebloom.netlify.app").origin;
assert.ok(read("robots.txt").includes("Sitemap: " + origin + "/sitemap.xml"));
for (const path of ["/", "/studio/"]) {
  const url = origin + path;
  const html = read(path + "index.html");
  assert.ok(sitemap.includes(`<loc>${url}</loc>`), "Missing sitemap entry for " + url);
  assert.ok(html.includes(`rel="canonical" href="${url}"`), "Invalid canonical for " + url);
  assert.ok(!html.includes('name="robots" content="noindex'), "Blocked indexing for " + url);
}
