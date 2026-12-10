"use client";

import { useState } from "react";
import ToolShell from "@/components/ui/ToolShell";
import { Button, CopyButton } from "@/components/ui/Primitives";

const SAMPLE = `{"name":"Mediabytez","tools":43,"local":true,"tags":["video","image","pdf"]}`;

export default function Page() {
  const [input, setInput] = useState("");
  const [output, setOutput] = useState("");
  const [status, setStatus] = useState(null);

  const run = (mode) => {
    try {
      const parsed = JSON.parse(input);
      setOutput(JSON.stringify(parsed, null, mode === "min" ? 0 : 2));
      const count = Array.isArray(parsed) ? `${parsed.length} items` : `${Object.keys(parsed).length} keys`;
      setStatus({ ok: true, msg: `Valid JSON · ${count}` });
    } catch (e) {
      setStatus({ ok: false, msg: e.message });
      setOutput("");
    }
  };

  return (
    <ToolShell slug="json-formatter">
      <div className="grid lg:grid-cols-2 gap-4">
        <div>
          <div className="flex items-center justify-between mb-2">
            <span className="text-[12px] font-medium text-ink-soft">Input</span>
            <button onClick={() => setInput(SAMPLE)} className="text-[12px] text-accent">Load sample</button>
          </div>
          <textarea value={input} onChange={(e) => setInput(e.target.value)} placeholder="Paste JSON here…"
            className="w-full h-[52vh] p-4 rounded-2xl border border-line bg-paper font-mono text-[13px] outline-none focus:border-ink resize-none" spellCheck={false} />
          <div className="flex gap-2 mt-3">
            <Button variant="accent" onClick={() => run("pretty")}>Pretty-print</Button>
            <Button variant="ghost" onClick={() => run("min")}>Minify</Button>
          </div>
        </div>
        <div>
          <div className="flex items-center justify-between mb-2 h-6">
            <span className="text-[12px] font-medium text-ink-soft">Output</span>
            {output && <CopyButton value={output} />}
          </div>
          <pre className="w-full h-[52vh] p-4 rounded-2xl border border-line bg-paper-2/40 font-mono text-[13px] overflow-auto whitespace-pre-wrap break-words">{output}</pre>
          {status && (
            <p className={`mt-3 text-[13px] ${status.ok ? "text-ok" : "text-accent"}`}>
              {status.ok ? "✓ " : "✕ "}{status.msg}
            </p>
          )}
        </div>
      </div>
    </ToolShell>
  );
}
