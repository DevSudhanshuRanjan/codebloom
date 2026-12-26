import type { MetadataRoute } from "next";
import { home, site, studio } from "@/lib/site";

export const dynamic = "force-static";

export default function sitemap(): MetadataRoute.Sitemap {
  return [home, studio].map(({ path }) => ({ url: new URL(path, site).href }));
}
