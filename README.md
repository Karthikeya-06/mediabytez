# Mediabytez

**Every creative tool, right in your browser.**

Mediabytez is a browser-native studio of creative and utility tools — video editing
with effects & transitions, a Canva-style photo editor, Office↔PDF conversion,
plus image, audio, data and developer utilities. Everything runs **100% on your
device**: no sign-up, no upload, no backend, and **no API keys**. Your files
never leave the browser tab.

> Inspired by the all-in-one, privacy-first Jellykit concept and dressed in the
> editorial/cinematic style of the *Emma Parker* portfolio template — but an
> original build using only open web tech and open-source libraries.

---

## ✨ Highlights

### 🎬 Professional video editor (`/tools/video-editor`)
A Canva-style, timeline-based editor rendered entirely with **ffmpeg.wasm**:
- Fixed **16:9 preview stage** (aspect follows your chosen output)
- Multi-clip **timeline** — add, trim, reorder, mute
- Per-clip **effects** (B&W, sepia, vintage, warm, cool, blur, vignette…)
- **Transitions** between clips (crossfade, dip to black/white, dissolve, wipe,
  slide, circle, pixelize)
- Draggable **text** titles/captions and **shapes** (rectangle, ellipse, line),
  each with its own on-screen time range — baked into the MP4 on export
- Export to **MP4**, all in the browser

### 🖼 Photo editor (`/tools/photo-editor`)
A Canva-style image studio: brightness / contrast / saturation / blur / hue,
vignette, 9 filter presets, crop with ratio presets, rotate & flip, draggable
text (fonts, colors, backgrounds) and shapes/stickers, export to PNG or JPG.

### 📄 Office ↔ PDF converters (`Documents` category)
| Tool | Engine | Fidelity |
|------|--------|----------|
| Word → PDF | mammoth + jsPDF | High (text, headings, tables, images) |
| Excel → PDF | SheetJS + autotable | High (one table per sheet) |
| PDF → PowerPoint | pdf.js + PptxGenJS | High (each page → a 16:9 slide image) |
| PDF → Word | pdf.js + docx | Text extraction (layout simplified) |
| PDF → Excel | pdf.js + SheetJS | Row/column heuristic (best on tabular PDFs) |
| PowerPoint → PDF | JSZip + jsPDF | Text + main image per slide |

> The three "reverse" conversions (PDF → Word / Excel / PPT) are best-effort:
> they extract content faithfully but can't perfectly reconstruct the original
> layout without server-side processing. Each tool states this in its UI.

### 🧰 40+ more tools
Image (compress, convert, resize, crop, rotate, EXIF viewer, metadata remover),
PDF (merge, split, images→PDF), Audio (extract, trim, tone generator, metronome,
voice recorder), Data (CSV viewer, CSV⇄JSON, JSON formatter), Developer (Base64,
hash, UUID, JWT decoder, URL encode), Text (word counter, case converter,
cleaner), Design (color picker w/ OKLCH, gradient generator), Utilities (QR
generator, unit converter).

Plus a universal **drop zone** (detects a file's type and opens the right tool),
a **⌘K command palette**, and **favorites / recents** stored only in your browser.

---

## 🔒 Why it's private & key-free
- Every tool uses **open, standard browser tech**: Canvas, Web Audio,
  `crypto.subtle`, `MediaRecorder`, WebAssembly.
- Heavy engines (**ffmpeg.wasm**, **pdf.js**) are **vendored locally** in
  `public/` so they work offline with no CDN and no cross-origin headers.
- No third-party API, no key, no telemetry, no account.

## 🛠 Tech stack
- **Next.js 16** (App Router) · **React 19** · **Tailwind CSS v4**
- **GSAP** — scroll & hero motion
- **ffmpeg.wasm** (`@ffmpeg/ffmpeg` + single-threaded `@ffmpeg/core`)
- **pdf.js** (`pdfjs-dist`), **pdf-lib**, **mammoth**, **SheetJS** (`xlsx`),
  **docx**, **PptxGenJS**, **jsPDF** + **autotable**, **JSZip**, **qrcode**

## 🚀 Getting started
```bash
npm install
npm run dev     # http://localhost:3000
npm run build   # production build
npm start       # serve the production build
```
The first time you use a video or PDF tool, the browser downloads the engine
(~32 MB for ffmpeg) once, then caches it — later runs work offline.

## ☁ Deployment
This is a standard Next.js app and deploys to **Vercel** with zero config:
1. Push this repo to GitHub.
2. Import it at [vercel.com/new](https://vercel.com/new) and deploy.

No environment variables are required.

## 📁 Project layout
```
app/
  page.js                 Home (hero, drop zone, categories, privacy)
  tools/<slug>/           One independent, client-side route per tool
    video-editor/         Pro 16:9 timeline editor
    photo-editor/         Canva-style photo studio
    [slug]/               Graceful "in the works" fallback
  category/[id]/          Category pages
  favorites/              Saved + recent (localStorage)
components/  layout/ home/ tools/ ui/ providers/
lib/
  tools.js        Central tool registry
  ffmpeg.js       ffmpeg.wasm loader (runtime UMD, offline)
  videoExport.js  Timeline export (effects / transitions / overlays)
  convert.js      Office↔PDF conversions
  pdfjs.js        pdf.js loader + text/image extraction
  exif.js csv.js wav.js img.js
public/ffmpeg/    Vendored ffmpeg core + worker
public/pdfjs/     Vendored pdf.js worker
```

## 📝 License
MIT — see [LICENSE](./LICENSE). Bundled open-source libraries retain their own
licenses (MIT / Apache-2.0).
