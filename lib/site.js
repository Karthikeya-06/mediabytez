// ---------------------------------------------------------------------------
// Site-wide config. Edit SUPPORT.handle to YOUR Buy Me a Coffee username.
// Create your page at https://buymeacoffee.com, then set the handle below.
// (Everything else — button, footer column — picks it up automatically.)
// ---------------------------------------------------------------------------
export const SUPPORT = {
  enabled: true,
  provider: "Buy Me a Coffee",
  handle: "vertual",                 // <-- CHANGE THIS to your real username
  get url() {
    return `https://www.buymeacoffee.com/${this.handle}`;
  },
  label: "Buy me a coffee",
  blurb: "Mediabytez is free and runs entirely in your browser. If it saved you a subscription, you can toss a coffee my way — it keeps the tools free for everyone.",
};

// ---------------------------------------------------------------------------
// Production URL. Resolves automatically on Vercel (no hardcoding needed).
// To use a custom domain later, set NEXT_PUBLIC_SITE_URL in Vercel env.
// ---------------------------------------------------------------------------
export const SITE_URL = (
  process.env.NEXT_PUBLIC_SITE_URL ||
  (process.env.VERCEL_PROJECT_PRODUCTION_URL
    ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
    : "http://localhost:3000")
).replace(/\/$/, "");

export const SITE = {
  name: "Mediabytez",
  tagline: "Every creative tool. Right in your browser.",
  description:
    "Free browser-based creative tools — video editor, photo editor, image compressor, PDF merge/split/convert, audio, data and developer utilities. No sign-up, no upload: your files never leave your device.",
  keywords: [
    "free online tools",
    "online video editor",
    "compress image online",
    "pdf to word",
    "merge pdf",
    "qr code generator",
    "photo editor online",
    "image converter",
    "browser tools",
    "no upload private tools",
  ],
};
