"use client";

import { useState, useEffect } from "react";
import ToolShell from "@/components/ui/ToolShell";
import { Button, Field } from "@/components/ui/Primitives";
import Icon from "@/components/ui/Icon";

export default function Page() {
  const [text, setText] = useState("https://mediabytez.studio");
  const [fg, setFg] = useState("#191714");
  const [bg, setBg] = useState("#f4f1ea");
  const [png, setPng] = useState("");
  const [svg, setSvg] = useState("");
  const [err, setErr] = useState("");

  useEffect(() => {
    let active = true;
    (async () => {
      setErr("");
      if (!text.trim()) { setPng(""); setSvg(""); return; }
      try {
        const QR = (await import("qrcode")).default;
        const opts = { margin: 2, width: 512, color: { dark: fg, light: bg } };
        const [dataUrl, svgStr] = await Promise.all([
          QR.toDataURL(text, opts),
          QR.toString(text, { ...opts, type: "svg" }),
        ]);
        if (active) { setPng(dataUrl); setSvg(svgStr); }
      } catch (e) { if (active) setErr("Text is too long for a QR code."); }
    })();
    return () => { active = false; };
  }, [text, fg, bg]);

  const svgUrl = svg ? URL.createObjectURL(new Blob([svg], { type: "image/svg+xml" })) : "";

  return (
    <ToolShell slug="qr-generator">
      <div className="grid lg:grid-cols-[1fr_340px] gap-8">
        <div className="rounded-2xl border border-line p-8 grid place-items-center min-h-[320px]" style={{ background: bg }}>
          {png ? <img src={png} alt="QR code" className="w-64 h-64" /> : <p className="text-muted text-sm">Enter text to generate</p>}
        </div>
        <aside className="space-y-5">
          <div className="rounded-2xl border border-line p-5 space-y-4">
            <Field label="Link or text">
              <textarea value={text} onChange={(e) => setText(e.target.value)} className="w-full h-24 p-3 rounded-lg border border-line bg-paper text-[13px] outline-none focus:border-ink resize-none" />
            </Field>
            <div className="grid grid-cols-2 gap-4">
              <Field label="Foreground"><input type="color" value={fg} onChange={(e) => setFg(e.target.value)} className="w-full h-10 rounded-lg border border-line bg-paper" /></Field>
              <Field label="Background"><input type="color" value={bg} onChange={(e) => setBg(e.target.value)} className="w-full h-10 rounded-lg border border-line bg-paper" /></Field>
            </div>
            {err && <p className="text-[12px] text-accent">{err}</p>}
          </div>
          {png && (
            <div className="grid grid-cols-2 gap-3">
              <a href={png} download="qr.png"><Button variant="accent" className="w-full"><Icon name="download" className="w-4 h-4" /> PNG</Button></a>
              <a href={svgUrl} download="qr.svg"><Button variant="ghost" className="w-full"><Icon name="download" className="w-4 h-4" /> SVG</Button></a>
            </div>
          )}
        </aside>
      </div>
    </ToolShell>
  );
}
