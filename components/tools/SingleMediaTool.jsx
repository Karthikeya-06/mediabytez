"use client";

import { useState, useCallback } from "react";
import { FileDrop, Button } from "@/components/ui/Primitives";
import Icon from "@/components/ui/Icon";
import { runFFmpeg } from "@/lib/ffmpeg";

// Load basic media metadata (duration, dims) from a File.
function loadMeta(file, kind) {
  return new Promise((resolve) => {
    const url = URL.createObjectURL(file);
    const el = document.createElement(kind === "audio" ? "audio" : "video");
    el.preload = "metadata";
    el.src = url;
    el.onloadedmetadata = () =>
      resolve({ url, duration: isFinite(el.duration) ? el.duration : 0, w: el.videoWidth || 0, h: el.videoHeight || 0 });
    el.onerror = () => resolve({ url, duration: 0, w: 0, h: 0 });
  });
}

const fmt = (s) => {
  if (!isFinite(s)) return "0:00";
  const m = Math.floor(s / 60);
  return `${m}:${Math.floor(s % 60).toString().padStart(2, "0")}`;
};

/**
 * Generic single-input ffmpeg tool.
 * props:
 *  accept, kind ('video'|'audio'|'image'), dropLabel, dropHint
 *  defaultOpts, renderControls(opts,setOpts,meta)
 *  buildArgs({inputName, opts, meta}) -> { args, outputName, outputMime, outExt }
 *  resultKind ('video'|'audio'|'image'|'download')
 *  downloadName(file) -> string
 */
export default function SingleMediaTool({
  accept, kind = "video", dropLabel, dropHint,
  defaultOpts = {}, renderControls, buildArgs, resultKind = "video", downloadBase = "mediabytez",
}) {
  const [file, setFile] = useState(null);
  const [meta, setMeta] = useState(null);
  const [opts, setOpts] = useState(defaultOpts);
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState(0);
  const [stage, setStage] = useState("");
  const [result, setResult] = useState(null);
  const [err, setErr] = useState("");

  const onFiles = useCallback(async (files) => {
    const f = files[0];
    setFile(f);
    setResult(null);
    setErr("");
    if (kind === "image") {
      setMeta({ url: URL.createObjectURL(f) });
    } else {
      setMeta(await loadMeta(f, kind));
    }
    // reset opts that depend on duration
    setOpts((o) => ({ ...defaultOpts, ...o }));
  }, [kind]); // eslint-disable-line

  const run = async () => {
    if (!file) return;
    setBusy(true);
    setErr("");
    setResult(null);
    setProgress(0);
    setStage("Loading engine (first run ~32 MB, then cached)…");
    try {
      const inputName = "input" + (file.name.match(/\.[a-z0-9]+$/i)?.[0] || ".bin");
      const { args, outputName, outputMime } = buildArgs({ inputName, opts, meta });
      setStage("Processing…");
      const blob = await runFFmpeg({
        inputFile: file, inputName, args, outputName, outputMime,
        onProgress: (p) => setProgress(p),
      });
      setResult({ url: URL.createObjectURL(blob), size: blob.size, name: outputName });
      setProgress(1);
      setStage("Done");
    } catch (e) {
      console.error(e);
      setErr(e?.message || "Processing failed. Try a different file or settings.");
    } finally {
      setBusy(false);
    }
  };

  if (!file) {
    return <FileDrop onFiles={onFiles} accept={accept} label={dropLabel} hint={dropHint} />;
  }

  return (
    <div className="grid lg:grid-cols-[1fr_320px] gap-6">
      <div>
        {/* Source preview */}
        <div className="rounded-2xl overflow-hidden bg-film grid place-items-center aspect-video">
          {kind === "video" && <video src={meta?.url} controls className="w-full h-full object-contain" />}
          {kind === "audio" && (
            <div className="w-full p-10 text-center">
              <Icon name="audio" className="w-10 h-10 mx-auto text-film-paper/60 mb-4" />
              <audio src={meta?.url} controls className="w-full" />
            </div>
          )}
          {kind === "image" && <img src={meta?.url} alt="" className="max-w-full max-h-full object-contain" />}
        </div>
        <div className="flex items-center justify-between mt-3 text-[12px] text-muted">
          <span className="truncate">{file.name}</span>
          <span>{meta?.duration ? fmt(meta.duration) : ""} · {(file.size / 1e6).toFixed(1)} MB</span>
        </div>
        <button onClick={() => { setFile(null); setResult(null); }} className="mt-3 text-[12px] text-muted hover:text-ink">
          ← Choose a different file
        </button>
      </div>

      <aside className="space-y-5">
        <div className="rounded-2xl border border-line p-5 space-y-4">
          {renderControls ? renderControls(opts, setOpts, meta, fmt) : <p className="text-sm text-muted">Ready to process.</p>}
        </div>

        <div className="rounded-2xl border border-ink bg-ink text-paper p-5">
          {!busy && !result && (
            <Button variant="accent" className="w-full" onClick={run}>Process</Button>
          )}
          {busy && (
            <div>
              <p className="text-[13px] mb-3">{stage}</p>
              <div className="h-1.5 rounded-full bg-paper/20 overflow-hidden">
                <div className="h-full bg-accent transition-all" style={{ width: `${Math.round(progress * 100)}%` }} />
              </div>
              <p className="text-[11px] text-paper/50 mt-2">{Math.round(progress * 100)}%</p>
            </div>
          )}
          {result && !busy && (
            <div>
              {resultKind === "video" && <video src={result.url} controls className="w-full rounded-lg mb-3" />}
              {resultKind === "audio" && <audio src={result.url} controls className="w-full mb-3" />}
              {resultKind === "image" && <img src={result.url} alt="" className="w-full rounded-lg mb-3" />}
              <a href={result.url} download={`${downloadBase}-${result.name}`}>
                <Button variant="accent" className="w-full">
                  <Icon name="download" className="w-4 h-4" /> Download ({(result.size / 1e6).toFixed(2)} MB)
                </Button>
              </a>
              <button onClick={() => setResult(null)} className="w-full mt-2 text-[12px] text-paper/60 hover:text-paper">Process again</button>
            </div>
          )}
          {err && <p className="text-[12px] text-accent-soft mt-3">{err}</p>}
        </div>
      </aside>
    </div>
  );
}
