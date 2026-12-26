import type { Metadata } from "next";

// URL is Netlify's main production URL, including during preview builds.
export const site = new URL(process.env.SITE_URL || process.env.URL || "https://codebloom.netlify.app");
export const home = {
  path: "/",
  title: "Codebloom – Free Code Wallpaper Generator for Desktop & Phone",
  description: "Turn your own code into a coding wallpaper with syntax highlighting, editor tabs, tilt and blur. Download a free 4K desktop, laptop or phone background.",
};
export const studio = {
  path: "/studio/",
  title: "Code Wallpaper Editor – Codebloom Studio",
  description: "Paste a snippet, choose a theme like Monokai or Andromeda and preview your code wallpaper. Export a PNG, JPEG or WebP at your screen size in your browser.",
};

export function pageMetadata({ path, title, description }: typeof home): Metadata {
  const image = {
    url: "/codebloom.png",
    width: 1200,
    height: 630,
    alt: "Codebloom wallpaper generator with five syntax-highlighted code wallpapers",
  };
  return {
    title, description,
    robots: { index: true, follow: true, "max-image-preview": "large" },
    alternates: { canonical: path },
    openGraph: { type: "website", siteName: "Codebloom", url: path, title, description, images: [image] },
    twitter: { card: "summary_large_image", title, description, images: [image] },
  };
}
