# Codebloom

Turn a piece of code you’re proud of into a wallpaper for your desktop, laptop, tablet or phone. Paste a snippet, pick a theme and download an image at your screen’s resolution.

![Codebloom home page with a gallery of five code wallpapers](docs/screenshots/home.png)

## Make a wallpaper

1. Choose **Generate wallpaper**. Paste your code over the sample or use **Code → Open file** to keep the original filename.
2. Pick a screen size above the preview. There are presets for 4K monitors, MacBooks and phones, plus a **Custom** option for other resolutions.
3. Choose a layout and a color theme. Codebloom detects the language and suggests a filename. You can change either in the **Code** tab.
4. Drag the preview up or down to frame the lines you want. Choose **Export** for a PNG, or use the arrow beside it for JPEG or WebP.

### Editor

This layout draws a file tree, tabs, breadcrumbs and line numbers around your snippet. The neighboring filenames are there for context. Only the active file contains your code.

![Desktop studio showing JavaScript in the Monokai theme with the Explorer and file tabs visible](docs/screenshots/studio.png)

Use **Editor** to resize the whole interface and **Text** to adjust the code independently. If a long line makes everything look too small, try turning off **Fit width** under **Customize → Typography**. Word wrap keeps the original source intact.

### Close-up

For a lock screen, try a short function in **Andromeda** with **−12° tilt** and **40% depth blur**. Drag the lines you want to keep sharp toward the center. Switch back to Editor at any time. Each layout remembers its own framing and effects.

<p>
  <img src="docs/screenshots/close-up.png" width="76%" alt="Andromeda close-up with a tilted JavaScript function in focus">
  <img src="docs/screenshots/phone.png" width="22%" alt="Mobile studio with the Phone preset and Andromeda selected">
</p>

## Where your code goes

Codebloom highlights and renders your code in the browser. It never runs the snippet or sends it to a server.

Your latest project is saved in `localStorage` for the current browser profile and site address. A different port or domain has its own copy. On a shared computer, use **Saved locally → Clear saved project** or **Code → Manage** before you leave.

## Run locally

Use Node.js 22.18 or newer and npm. Run these commands from the repository root.

```sh
npm ci
npm run dev
```

Open [localhost:3000](http://localhost:3000) or the address printed by Next.js. Go straight to [/studio/](http://localhost:3000/studio/) to start editing. Local development requires no API keys or database.

| Command | Purpose |
| --- | --- |
| `npm test` | Run the language detection, editor layout and project state tests |
| `npm run lint` | Check the source with ESLint |
| `npm run typecheck` | Check TypeScript without emitting files |
| `npm run build` then `npm start` | Run a production build with the Next.js server |
| `npm run build:static` | Generate the static site in `out/` and check the sitemap and canonical URLs |

## How it works

The interface uses Next.js, React, TypeScript and Tailwind CSS. The wallpaper itself is drawn with Canvas 2D.

- [Syntax highlighting](lib/syntax.ts) combines language detection with Highlight.js grammars for 28 languages. Short snippets sometimes need a manual selection.
- [The design settings](lib/design.ts) include 12 palettes, screen presets and sample code.
- [The editor renderer](lib/editor.ts) draws the window around the code. [The layout logic](lib/editor-layout.ts) handles wrapping and sizing.
- [The wallpaper renderer](lib/wallpaper.ts) uses the same scene for the preview and the exported image, so you can make a 4K wallpaper on a smaller display.

## Deploy to Netlify

Connect the repository to Netlify. [netlify.toml](netlify.toml) sets the build command to `npm run build:static` and the publish directory to `out`.

The build uses Netlify’s production `URL` for the sitemap, canonical links and sharing previews. Set `SITE_URL` to override it. Outside Netlify the default is `https://codebloom.netlify.app`.

For [Google Search Console](https://search.google.com/search-console/) verification, set `GOOGLE_SITE_VERIFICATION` to the HTML tag’s `content` value, rebuild and submit `sitemap.xml`.

## Credits

The interface adapts [Animated Tabs](https://ui.aceternity.com/components/tabs) and [Dot Backgrounds](https://ui.aceternity.com/components/grid-and-dot-backgrounds) from Aceternity UI and [Decrypted Text](https://reactbits.dev/text-animations/decrypted-text) from React Bits. See the [third-party notices](public/licenses) for React Bits, Highlight.js and the bundled fonts.
