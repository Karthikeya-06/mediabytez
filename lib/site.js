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
