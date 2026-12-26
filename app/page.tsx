import Link from "next/link";
import { ArrowUpRight, ArrowRight } from "lucide-react";
import "@fontsource/mr-dafoe/latin-400.css";
import { Wordmark } from "@/components/ui";
import { Guide, WallpaperGallery } from "@/components/welcome";
import { Waves } from "@/components/waves";
import { home, pageMetadata, site, studio } from "@/lib/site";
import "./welcome.css";

export const metadata = pageMetadata(home);

const structuredData = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "WebSite",
      "@id": new URL("#website", site).href,
      name: "Codebloom",
      url: site.href,
      description: home.description,
      inLanguage: "en",
    },
    {
      "@type": "WebApplication",
      name: "Codebloom",
      url: new URL(studio.path, site).href,
      isPartOf: { "@id": new URL("#website", site).href },
      description: studio.description,
      image: new URL("/codebloom.png", site).href,
      applicationCategory: "DesignApplication",
      operatingSystem: "Any",
      isAccessibleForFree: true,
      offers: { "@type": "Offer", price: 0, priceCurrency: "USD" },
    },
  ],
};

export default function Page() {
  return (
    <div className="welcome">
      <script type="application/ld+json" dangerouslySetInnerHTML={{
        __html: JSON.stringify(structuredData).replace(/</g, "\\u003c"),
      }} />
      <header className="welcome-header flex items-center justify-between">
        <Wordmark />
        <nav className="flex items-center" aria-label="Main">
          <Guide />
          <Link className="studio-link flex items-center" href="/studio/" prefetch={false}>
            Open studio <ArrowUpRight size={16} />
          </Link>
        </nav>
      </header>
      <main>
        <section className="intro" aria-labelledby="welcome-title">
          <Waves />
          <div className="intro-copy flex flex-col items-center text-center">
            <h1 id="welcome-title" aria-label="Welcome to Codebloom">
              <span className="salute font-mono">Welcome to</span>
              <span className="signature">Code<span className="script">bloom<svg aria-hidden="true" viewBox="0 0 400 42" fill="none">
                <path d="M7 33C93 8 252 -3 389 16C294 8 157 15 82 33" />
              </svg></span></span>
            </h1>
            <p>Turn your code into a wallpaper you’ll love.<br />Made for your desktop, laptop, or phone.</p>
            <Link className="generate-link inline-flex items-center" href="/studio/" prefetch={false}>
              Generate wallpaper <ArrowRight size={20} />
            </Link>
          </div>
        </section>
        <WallpaperGallery />
      </main>
    </div>
  );
}
