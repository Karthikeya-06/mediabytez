"use client";

import { useState, useRef, useEffect, useCallback, useMemo } from "react";
import { FileDrop, Button, Field } from "@/components/ui/Primitives";
import Icon from "@/components/ui/Icon";
import {
  EFFECTS, effectById, TRANSITIONS, RESOLUTIONS, resById, exportVideo, probeHasAudio,
  PRESETS, CAPTION_STYLES, captionStyleById,
} from "@/lib/videoExport";

let _id = 0;
const uid = () => ++_id;
const FONTS = ["Inter", "Georgia", "Impact", "Courier New", "Fraunces"];
const fmt = (s) => { if (!isFinite(s) || s < 0) s = 0; const m = Math.floor(s / 60); const sec = Math.floor(s % 60); return `${m}:${sec.toString().padStart(2, "0")}`; };
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

function loadClip(file) {
  return new Promise((resolve) => {
    const url = URL.createObjectURL(file);
    const v = document.createElement("video");
    v.preload = "metadata"; v.muted = true; v.src = url;
    const grabThumb = (duration) => {
      v.currentTime = Math.min(0.1, duration / 2);
      v.onseeked = () => {
        const c = document.createElement("canvas");
        const scale = 160 / (v.videoWidth || 160);
        c.width = 160; c.height = Math.max(1, Math.round((v.videoHeight || 90) * scale));
        try { c.getContext("2d").drawImage(v, 0, 0, c.width, c.height); } catch {}
        resolve({ id: uid(), file, url, name: file.name, duration, start: 0, end: duration, effect: "none", muted: false, thumb: c.toDataURL("image/jpeg", 0.6), hasAudio: undefined });
      };
    };
    v.onloadedmetadata = () => {
      if (isFinite(v.duration) && v.duration > 0.1) { grabThumb(v.duration); return; }
      // WebM/streams can report Infinity or ~0 until seeked to the end — force it.
      const onBigSeek = () => {
        v.onseeked = null;
        const duration = isFinite(v.duration) && v.duration > 0.1 ? v.duration : 5;
        v.currentTime = 0;
        setTimeout(() => grabThumb(duration), 0);
      };
      v.onseeked = onBigSeek;
      v.currentTime = 1e101;
    };
    v.onerror = () => resolve({ id: uid(), file, url, name: file.name, duration: 5, start: 0, end: 5, effect: "none", muted: false, thumb: null });
  });
}

export default function VideoEditor() {
  const [clips, setClips] = useState([]);
  const [overlays, setOverlays] = useState([]);       // graphics: text / rect / ellipse / line
  const [captions, setCaptions] = useState([]);       // dynamic captions (timed text)
  const [music, setMusic] = useState(null);           // { file, name, volume }
  const [sel, setSel] = useState(null);               // { kind:'overlay'|'caption', id }
  const [curIdx, setCurIdx] = useState(0);            // active clip index
  const [tab, setTab] = useState("media");
  const [playing, setPlaying] = useState(false);
  const [playhead, setPlayhead] = useState(0);        // seconds across whole timeline
  const [pxPerSec, setPxPerSec] = useState(46);
  const [options, setOptions] = useState({ res: "720", fps: 30, transition: "fade", transitionDur: 0.6, keepAudio: true, presetId: "crossfade" });
  const [exporting, setExporting] = useState(false);
  const [stageMsg, setStageMsg] = useState("");
  const [progress, setProgress] = useState(0);
  const [result, setResult] = useState(null);
  const [resultSize, setResultSize] = useState(0);
  const [err, setErr] = useState("");
  const [showExport, setShowExport] = useState(false);
  const [showKeys, setShowKeys] = useState(false);

  const videoRef = useRef(null);
  const stageRef = useRef(null);
  const rafRef = useRef(0);
  const curIdxRef = useRef(0);
  const playheadRef = useRef(0);
  const drag = useRef(null);

  const res = resById(options.res);
  const durs = useMemo(() => clips.map((c) => Math.max(0.2, c.end - c.start)), [clips]);
  const offsets = useMemo(() => { const o = []; let a = 0; for (const d of durs) { o.push(a); a += d; } return o; }, [durs]);
  const total = useMemo(() => durs.reduce((a, d) => a + d, 0), [durs]);
  const active = clips[curIdx] || null;

  const clipIndexAt = useCallback((t) => {
    for (let i = clips.length - 1; i >= 0; i--) if (t >= offsets[i] - 1e-6) return i;
    return 0;
  }, [clips.length, offsets]);

  // ---------- media ----------
  const addFiles = useCallback(async (files) => {
    const loaded = await Promise.all(files.map(loadClip));
    setClips((p) => [...p, ...loaded]);
  }, []);

  // ---------- transport ----------
  const loadClipIntoVideo = useCallback((i, localT, autoplay) => {
    const v = videoRef.current; const c = clips[i]; if (!v || !c) return;
    curIdxRef.current = i; setCurIdx(i);
    const seek = clamp(localT ?? c.start, c.start, c.end);
    if (v.src !== c.url) {
      v.src = c.url;
      const onReady = () => { v.currentTime = seek; if (autoplay) v.play().catch(() => {}); v.removeEventListener("loadeddata", onReady); };
      v.addEventListener("loadeddata", onReady);
    } else {
      v.currentTime = seek; if (autoplay) v.play().catch(() => {});
    }
  }, [clips]);

  const tick = useCallback(() => {
    const v = videoRef.current; if (!v) return;
    const i = curIdxRef.current; const c = clips[i]; if (!c) return;
    if (v.currentTime >= c.end - 0.04) {
      if (i + 1 < clips.length) {
        loadClipIntoVideo(i + 1, clips[i + 1].start, true);
        playheadRef.current = offsets[i + 1]; setPlayhead(offsets[i + 1]);
      } else {
        v.pause(); setPlaying(false); playheadRef.current = total; setPlayhead(total);
        cancelAnimationFrame(rafRef.current); return;
      }
    } else {
      const ph = offsets[i] + (v.currentTime - c.start);
      playheadRef.current = ph; setPlayhead(ph);
    }
    rafRef.current = requestAnimationFrame(tick);
  }, [clips, offsets, total, loadClipIntoVideo]);

  const play = useCallback(() => {
    if (!clips.length) return;
    let ph = playheadRef.current; if (ph >= total - 0.05) ph = 0; // restart from top if at end
    const i = clipIndexAt(ph);
    loadClipIntoVideo(i, clips[i].start + (ph - offsets[i]), true);
    playheadRef.current = ph; setPlayhead(ph);
    setPlaying(true);
    cancelAnimationFrame(rafRef.current);
    rafRef.current = requestAnimationFrame(tick);
  }, [clips, total, offsets, clipIndexAt, loadClipIntoVideo, tick]);

  const pause = useCallback(() => {
    videoRef.current?.pause(); setPlaying(false); cancelAnimationFrame(rafRef.current);
  }, []);
  const toggle = useCallback(() => (playing ? pause() : play()), [playing, play, pause]);

  const seekTo = useCallback((t) => {
    t = clamp(t, 0, total || 0);
    pause();
    const i = clipIndexAt(t);
    loadClipIntoVideo(i, clips[i].start + (t - offsets[i]), false);
    playheadRef.current = t; setPlayhead(t);
  }, [total, clipIndexAt, clips, offsets, loadClipIntoVideo, pause]);

  // load first clip when clips first appear / selection jumps
  useEffect(() => {
    if (clips.length && !videoRef.current?.src) loadClipIntoVideo(0, clips[0].start, false);
  }, [clips.length, loadClipIntoVideo]);

  useEffect(() => () => cancelAnimationFrame(rafRef.current), []);

  // keep the preview's audio in sync with the active clip's mute / volume
  useEffect(() => {
    const v = videoRef.current; if (!v) return;
    const c = clips[curIdx];
    v.muted = !options.keepAudio || !c || !!c.muted;
    v.volume = c ? Math.min(1, Math.max(0, c.volume ?? 1)) : 1;
  }, [curIdx, clips, options.keepAudio]);

  // NLE-style keyboard shortcuts
  useEffect(() => {
    const onKey = (e) => {
      if (!clips.length) return;
      if (/INPUT|TEXTAREA|SELECT/.test(e.target.tagName) || e.target.isContentEditable) return;
      const frame = 1 / (options.fps || 30);
      switch (e.code) {
        case "Space": e.preventDefault(); toggle(); break;
        case "KeyS": e.preventDefault(); splitAtPlayhead(); break;
        case "KeyM": { const a = clips[curIdxRef.current]; if (a) toggleMute(a.id); break; }
        case "KeyD": if (e.shiftKey) { const a = clips[curIdxRef.current]; if (a) duplicateClip(a.id); } break;
        case "Delete": case "Backspace": { const a = clips[curIdxRef.current]; if (a) removeClip(a.id); break; }
        case "Home": e.preventDefault(); seekTo(0); break;
        case "End": e.preventDefault(); seekTo(total); break;
        case "ArrowLeft": e.preventDefault(); seekTo(playheadRef.current - (e.shiftKey ? 1 : frame)); break;
        case "ArrowRight": e.preventDefault(); seekTo(playheadRef.current + (e.shiftKey ? 1 : frame)); break;
        default: break;
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [toggle, clips, seekTo, total, options.fps]); // eslint-disable-line react-hooks/exhaustive-deps

  // ---------- clip ops ----------
  const updClip = (id, patch) => setClips((p) => p.map((c) => (c.id === id ? { ...c, ...patch } : c)));
  const removeClip = (id) => setClips((p) => { const n = p.filter((c) => c.id !== id); if (curIdxRef.current >= n.length) { curIdxRef.current = Math.max(0, n.length - 1); setCurIdx(curIdxRef.current); } return n; });
  const moveClip = (id, d) => setClips((p) => { const i = p.findIndex((c) => c.id === id); const j = i + d; if (j < 0 || j >= p.length) return p; const n = [...p]; [n[i], n[j]] = [n[j], n[i]]; return n; });
  const toggleMute = (id) => setClips((p) => p.map((c) => (c.id === id ? { ...c, muted: !c.muted } : c)));
  const duplicateClip = (id) => setClips((p) => { const i = p.findIndex((c) => c.id === id); if (i < 0) return p; const n = [...p]; n.splice(i + 1, 0, { ...p[i], id: uid() }); return n; });
  const splitAtPlayhead = () => {
    const i = curIdxRef.current; const c = clips[i]; if (!c) return;
    const localSplit = c.start + (playheadRef.current - offsets[i]);
    if (localSplit <= c.start + 0.15 || localSplit >= c.end - 0.15) return; // too close to an edge to split
    setClips((p) => {
      const idx = p.findIndex((x) => x.id === c.id); if (idx < 0) return p;
      const left = { ...p[idx], end: localSplit };
      const right = { ...p[idx], id: uid(), start: localSplit };
      const n = [...p]; n.splice(idx, 1, left, right); return n;
    });
  };

  // ---------- overlays (graphics) ----------
  const addText = () => { const id = uid(); setOverlays((p) => [...p, { id, type: "text", cap: false, x: 0.5, y: 0.5, size: 0.09, text: "Your text", color: "#ffffff", bg: true, bgColor: "#191714", font: "Inter", weight: 700, stroke: null, start: 0, end: Math.max(2, total) }]); setSel({ kind: "overlay", id }); setTab("text"); };
  const addShape = (shape) => { const id = uid(); setOverlays((p) => [...p, { id, type: shape, cap: false, x: 0.5, y: 0.5, w: 0.3, h: 0.2, color: "#b4512e", opacity: 1, start: 0, end: Math.max(2, total) }]); setSel({ kind: "overlay", id }); setTab("shapes"); };
  const updOv = (id, patch) => setOverlays((p) => p.map((o) => (o.id === id ? { ...o, ...patch } : o)));
  const delOv = (id) => { setOverlays((p) => p.filter((o) => o.id !== id)); setSel(null); };

  // ---------- dynamic captions ----------
  const [capText, setCapText] = useState("");
  const [capStyle, setCapStyle] = useState("tiktok");
  const makeCaption = (text, start, end, styleId) => {
    const s = captionStyleById(styleId);
    return { id: uid(), type: "text", cap: true, styleId, text, start, end, x: 0.5, y: s.y, size: s.size, font: s.font, weight: s.weight, color: s.color, bg: s.bg, bgColor: s.bgColor, stroke: s.stroke, upper: s.id === "tiktok" || s.id === "yellow", anim: s.anim };
  };
  const generateCaptions = () => {
    const lines = capText.split("\n").map((l) => l.trim()).filter(Boolean);
    if (!lines.length || !total) return;
    // weight each line's on-screen time by its length (feels dynamic / speech-paced)
    const weights = lines.map((l) => Math.max(6, l.length));
    const sum = weights.reduce((a, b) => a + b, 0);
    let t = 0; const out = [];
    lines.forEach((line, i) => {
      const dur = (weights[i] / sum) * total;
      out.push(makeCaption(line, +t.toFixed(2), +Math.min(total, t + dur).toFixed(2), capStyle));
      t += dur;
    });
    setCaptions(out);
    setSel(out[0] ? { kind: "caption", id: out[0].id } : null);
  };
  const addOneCaption = () => { const st = clamp(playhead, 0, Math.max(0, total - 1)); const c = makeCaption("New caption", +st.toFixed(2), +Math.min(total, st + 2).toFixed(2), capStyle); setCaptions((p) => [...p, c]); setSel({ kind: "caption", id: c.id }); };
  const updCap = (id, patch) => setCaptions((p) => p.map((c) => (c.id === id ? { ...c, ...patch } : c)));
  const delCap = (id) => { setCaptions((p) => p.filter((c) => c.id !== id)); setSel(null); };
  const restyleCaptions = (styleId) => { setCapStyle(styleId); const s = captionStyleById(styleId); setCaptions((p) => p.map((c) => ({ ...c, styleId, y: s.y, size: s.size, font: s.font, weight: s.weight, color: s.color, bg: s.bg, bgColor: s.bgColor, stroke: s.stroke, upper: s.id === "tiktok" || s.id === "yellow", anim: s.anim }))); };

  // selected element resolver
  const selEl = sel ? (sel.kind === "overlay" ? overlays.find((o) => o.id === sel.id) : captions.find((c) => c.id === sel.id)) : null;
  const patchSel = (patch) => { if (!sel) return; sel.kind === "overlay" ? updOv(sel.id, patch) : updCap(sel.id, patch); };

  // ---------- preset ----------
  const applyPreset = (p) => {
    setOptions((o) => ({ ...o, transition: p.transition, transitionDur: p.dur || 0.0001, presetId: p.id }));
    if (p.effect) setClips((cs) => cs.map((c) => ({ ...c, effect: p.effect })));
  };

  // ---------- drag overlays on stage ----------
  const onOvDown = (e, kind, id, mode) => {
    e.preventDefault(); e.stopPropagation(); setSel({ kind, id });
    const rect = stageRef.current.getBoundingClientRect();
    const o = (kind === "overlay" ? overlays : captions).find((x) => x.id === id);
    drag.current = { kind, id, mode, rect, sx: e.clientX, sy: e.clientY, o: { ...o } };
    window.addEventListener("pointermove", onMove); window.addEventListener("pointerup", onUp);
  };
  const onMove = (e) => {
    const d = drag.current; if (!d) return;
    const dx = (e.clientX - d.sx) / d.rect.width, dy = (e.clientY - d.sy) / d.rect.height;
    const set = d.kind === "overlay" ? updOv : updCap;
    if (d.mode === "move") set(d.id, { x: clamp(d.o.x + dx, 0, 1), y: clamp(d.o.y + dy, 0, 1) });
    else if (d.o.type === "text") set(d.id, { size: Math.max(0.02, d.o.size + dx * 0.25) });
    else set(d.id, { w: Math.max(0.03, d.o.w + dx), h: Math.max(0.03, d.o.h + dy) });
  };
  const onUp = () => { drag.current = null; window.removeEventListener("pointermove", onMove); window.removeEventListener("pointerup", onUp); };

  // ---------- export ----------
  const doExport = async () => {
    if (!clips.length) return;
    setErr(""); setExporting(true); setProgress(0); setResult(null); setShowExport(true);
    setStageMsg("Loading engine (first run ~32 MB, then cached)…");
    try {
      const prepared = [];
      for (const c of clips) {
        let hasAudio = c.hasAudio;
        if (options.keepAudio && hasAudio === undefined) { setStageMsg(`Checking audio in ${c.name}…`); hasAudio = await probeHasAudio(c.file); updClip(c.id, { hasAudio }); }
        prepared.push({ ...c, hasAudio });
      }
      const allOverlays = [...overlays, ...captions];
      const blob = await exportVideo({ clips: prepared, options: { ...options, overlays: allOverlays, music }, onStage: setStageMsg, onProgress: setProgress });
      setResult(URL.createObjectURL(blob)); setResultSize(blob.size); setStageMsg("Done"); setProgress(1);
    } catch (e) { console.error(e); setErr(e?.message || "Export failed. Try fewer clips or a lower resolution."); }
    finally { setExporting(false); }
  };

  // ============================ EMPTY STATE ============================
  if (!clips.length) {
    return (
      <div>
        <FileDrop onFiles={addFiles} accept="video/*" multiple label="Drop video clips to start editing" hint="MP4, WebM, MOV — a Canva-style editor with trending presets, dynamic captions, music and transitions. Nothing is uploaded." />
        <div className="grid sm:grid-cols-4 gap-3 mt-8">
          {[["Canva-style timeline", "Multi-track timeline, playhead, zoom & live transport."], ["Trending presets", "One-tap looks: Smooth, Film, Zoom Punch, Glitch & more."], ["Dynamic captions", "Type lines, auto-timed & styled — TikTok, Yellow Pop, Subtitle Bar."], ["Music + export", "Drop a track, mix it in, export MP4 in your browser."]].map(([t, d]) => (
            <div key={t} className="rounded-2xl border border-line p-4"><h3 className="font-medium text-[14px] mb-1">{t}</h3><p className="text-[12px] text-muted leading-relaxed">{d}</p></div>
          ))}
        </div>
      </div>
    );
  }

  const RAIL = [["media", "Media", "video"], ["presets", "Presets", "sparkle"], ["text", "Text", "text"], ["captions", "Captions", "grid"], ["shapes", "Shapes", "design"], ["style", "Style", "image"], ["audio", "Audio", "audio"]];
  const trackW = Math.max(total, 10) * pxPerSec;
  const rulerStep = pxPerSec < 26 ? 10 : pxPerSec < 60 ? 5 : 2;
  const ticks = []; for (let s = 0; s <= Math.max(total, 10); s += rulerStep) ticks.push(s);
  const visibleCaps = captions.filter((c) => playhead >= c.start && playhead <= c.end);
  const visibleOvs = overlays.filter((o) => playhead >= (o.start ?? 0) && playhead <= (o.end ?? 9e9));

  return (
    <div className="rounded-2xl border border-line overflow-hidden bg-paper">
      {/* ============ TOP BAR ============ */}
      <div className="flex items-center justify-between gap-3 px-3 h-12 border-b border-line bg-paper-2/60">
        <div className="flex items-center gap-2 text-[12px] text-ink-soft">
          <span className="font-medium text-ink">Mediabytez Studio</span>
          <span className="text-muted hidden sm:inline">· {clips.length} clip{clips.length > 1 ? "s" : ""} · {res.name} · {options.fps}fps</span>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="ghost" className="h-8 px-3 text-[12px]" onClick={() => seekTo(0)}>Restart</Button>
          <Button variant="accent" className="h-8 px-4 text-[12px]" onClick={doExport}><Icon name="download" className="w-4 h-4" /> Export</Button>
        </div>
      </div>

      <div className="grid grid-cols-[62px_280px_1fr] max-[900px]:grid-cols-1">
        {/* ============ LEFT RAIL ============ */}
        <div className="flex flex-col gap-1 p-2 border-r border-line max-[900px]:flex-row max-[900px]:overflow-x-auto">
          {RAIL.map(([id, label, icon]) => (
            <button key={id} onClick={() => setTab(id)} className={`shrink-0 w-full max-[900px]:w-16 h-14 rounded-xl grid place-items-center gap-0.5 text-[10px] transition-colors ${tab === id ? "bg-ink text-paper" : "text-ink-soft hover:bg-paper-2"}`}>
              <Icon name={icon} className="w-5 h-5" /> {label}
            </button>
          ))}
        </div>

        {/* ============ CONTEXT PANEL ============ */}
        <div className="border-r border-line p-4 overflow-y-auto max-h-[70vh] max-[900px]:max-h-none space-y-4">
          {tab === "media" && (
            <>
              <div className="flex items-center justify-between">
                <h3 className="font-medium text-[13px]">Clips</h3>
                <label className="text-[12px] text-accent cursor-pointer">+ Add
                  <input type="file" accept="video/*" multiple className="hidden" onChange={(e) => addFiles(Array.from(e.target.files))} />
                </label>
              </div>
              {active && (
                <div className="rounded-xl border border-line p-3 space-y-3">
                  <p className="text-[12px] font-medium truncate">{active.name}</p>
                  <Field label="Trim in" hint={fmt(active.start)}><input type="range" min="0" max={active.duration} step="0.1" value={active.start} onChange={(e) => updClip(active.id, { start: Math.min(parseFloat(e.target.value), active.end - 0.2) })} className="w-full" /></Field>
                  <Field label="Trim out" hint={fmt(active.end)}><input type="range" min="0" max={active.duration} step="0.1" value={active.end} onChange={(e) => updClip(active.id, { end: Math.max(parseFloat(e.target.value), active.start + 0.2) })} className="w-full" /></Field>
                  <div className="pt-1 border-t border-line">
                    <div className="flex items-center justify-between text-[12px] text-ink-soft mb-1.5 mt-2">
                      <span className="flex items-center gap-1.5"><Icon name={active.muted ? "mute" : "volume"} className="w-4 h-4" /> Clip volume</span>
                      <span className={active.muted ? "text-accent" : ""}>{active.muted ? "Muted" : `${Math.round((active.volume ?? 1) * 100)}%`}</span>
                    </div>
                    <input type="range" min="0" max="150" value={active.muted ? 0 : Math.round((active.volume ?? 1) * 100)} disabled={active.muted}
                      onChange={(e) => { const v = parseInt(e.target.value); updClip(active.id, { volume: v / 100, muted: v === 0 }); }} className="w-full disabled:opacity-40" />
                    <button onClick={() => toggleMute(active.id)} className="mt-2 inline-flex items-center gap-1.5 text-[12px] text-accent">
                      <Icon name={active.muted ? "volume" : "mute"} className="w-3.5 h-3.5" /> {active.muted ? "Unmute clip" : "Mute clip"}
                    </button>
                  </div>
                </div>
              )}
              <p className="text-[11px] text-muted">Select a clip on the timeline to trim it. Drag more files onto the page to add clips.</p>
            </>
          )}

          {tab === "presets" && (
            <>
              <h3 className="font-medium text-[13px]">Trending presets</h3>
              <p className="text-[11px] text-muted -mt-2">One tap sets the transition & look across your whole edit.</p>
              <div className="grid grid-cols-2 gap-2">
                {PRESETS.map((p) => (
                  <button key={p.id} onClick={() => applyPreset(p)} className={`text-left rounded-xl border p-3 transition-colors ${options.presetId === p.id ? "border-accent bg-accent/5" : "border-line hover:border-ink"}`}>
                    <div className="text-[18px] leading-none mb-1">{p.emoji}</div>
                    <div className="text-[12px] font-medium">{p.name}</div>
                    <div className="text-[10px] text-muted leading-tight mt-0.5">{p.desc}</div>
                  </button>
                ))}
              </div>
              <Field label="Transition length" hint={`${options.transitionDur.toFixed(1)}s`}>
                <input type="range" min="0.2" max="1.5" step="0.1" value={options.transitionDur} onChange={(e) => setOptions((o) => ({ ...o, transitionDur: parseFloat(e.target.value) }))} className="w-full" />
              </Field>
            </>
          )}

          {tab === "text" && (
            <>
              <Button variant="accent" className="w-full" onClick={addText}><Icon name="plus" className="w-4 h-4" /> Add text</Button>
              {selEl && sel.kind === "overlay" && selEl.type === "text" && (
                <div className="space-y-3">
                  <textarea value={selEl.text} onChange={(e) => patchSel({ text: e.target.value })} className="w-full h-14 p-2 rounded-lg border border-line bg-paper text-[13px] resize-none" />
                  <Slider label="Size" value={Math.round(selEl.size * 100)} min={2} max={28} onChange={(v) => patchSel({ size: v / 100 })} />
                  <select value={selEl.font} onChange={(e) => patchSel({ font: e.target.value })} className="w-full h-9 px-2 rounded-lg border border-line bg-paper text-[12px]">{FONTS.map((f) => <option key={f}>{f}</option>)}</select>
                  <div className="flex items-center gap-3 flex-wrap">
                    <label className="text-[12px] flex items-center gap-1.5">Color<input type="color" value={selEl.color} onChange={(e) => patchSel({ color: e.target.value })} className="w-8 h-8 rounded border border-line" /></label>
                    <label className="text-[12px] flex items-center gap-1.5"><input type="checkbox" checked={selEl.bg} onChange={(e) => patchSel({ bg: e.target.checked })} /> BG</label>
                    {selEl.bg && <input type="color" value={selEl.bgColor} onChange={(e) => patchSel({ bgColor: e.target.value })} className="w-8 h-8 rounded border border-line" />}
                  </div>
                  <TimeRange el={selEl} total={total} upd={patchSel} />
                  <button onClick={() => delOv(selEl.id)} className="text-[12px] text-accent">Delete element</button>
                </div>
              )}
              {!(selEl && sel?.kind === "overlay" && selEl.type === "text") && <p className="text-[12px] text-muted">Add a title or caption and drag it onto the frame.</p>}
            </>
          )}

          {tab === "captions" && (
            <>
              <h3 className="font-medium text-[13px]">Dynamic captions</h3>
              <p className="text-[11px] text-muted -mt-2">Type your lines — one per line. They’re auto-timed across the video (longer lines stay up longer) and animate in on the beat.</p>
              <textarea value={capText} onChange={(e) => setCapText(e.target.value)} placeholder={"Wait for it…\nThis changes everything\nSmash that follow"} className="w-full h-24 p-2 rounded-lg border border-line bg-paper text-[13px] resize-none" />
              <div>
                <p className="text-[11px] text-ink-soft mb-1.5">Style</p>
                <div className="flex flex-wrap gap-1.5">
                  {CAPTION_STYLES.map((s) => (
                    <button key={s.id} onClick={() => restyleCaptions(s.id)} className={`h-8 px-2.5 rounded-full text-[11px] border ${capStyle === s.id ? "bg-ink text-paper border-ink" : "border-line hover:border-ink"}`}>{s.name}</button>
                  ))}
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <Button variant="accent" onClick={generateCaptions}>Generate track</Button>
                <Button variant="ghost" onClick={addOneCaption}>+ One caption</Button>
              </div>
              {captions.length > 0 && (
                <div className="space-y-1.5 pt-1">
                  <p className="text-[11px] text-muted">{captions.length} caption{captions.length > 1 ? "s" : ""} · click to edit</p>
                  <div className="max-h-44 overflow-y-auto space-y-1 pr-1">
                    {captions.map((c) => (
                      <button key={c.id} onClick={() => { setSel({ kind: "caption", id: c.id }); seekTo(c.start); }} className={`w-full text-left rounded-lg border px-2.5 py-1.5 text-[12px] flex items-center justify-between gap-2 ${sel?.kind === "caption" && sel.id === c.id ? "border-accent bg-accent/5" : "border-line"}`}>
                        <span className="truncate">{c.text}</span><span className="text-[10px] text-muted shrink-0">{fmt(c.start)}</span>
                      </button>
                    ))}
                  </div>
                </div>
              )}
              {selEl && sel?.kind === "caption" && (
                <div className="space-y-2 pt-2 border-t border-line">
                  <textarea value={selEl.text} onChange={(e) => patchSel({ text: e.target.value })} className="w-full h-12 p-2 rounded-lg border border-line bg-paper text-[13px] resize-none" />
                  <Slider label="Size" value={Math.round(selEl.size * 100)} min={3} max={16} onChange={(v) => patchSel({ size: v / 100 })} />
                  <TimeRange el={selEl} total={total} upd={patchSel} />
                  <button onClick={() => delCap(selEl.id)} className="text-[12px] text-accent">Delete caption</button>
                </div>
              )}
            </>
          )}

          {tab === "shapes" && (
            <>
              <div className="grid grid-cols-3 gap-2">
                <Button variant="ghost" onClick={() => addShape("rect")}>▭</Button>
                <Button variant="ghost" onClick={() => addShape("ellipse")}>⬭</Button>
                <Button variant="ghost" onClick={() => addShape("line")}>━</Button>
              </div>
              {selEl && sel?.kind === "overlay" && selEl.type !== "text" && (
                <div className="space-y-3">
                  <label className="text-[12px] flex items-center gap-2">Color<input type="color" value={selEl.color} onChange={(e) => patchSel({ color: e.target.value })} className="w-8 h-8 rounded border border-line" /></label>
                  <Slider label="Opacity" value={Math.round(selEl.opacity * 100)} min={10} max={100} onChange={(v) => patchSel({ opacity: v / 100 })} />
                  <TimeRange el={selEl} total={total} upd={patchSel} />
                  <button onClick={() => delOv(selEl.id)} className="text-[12px] text-accent">Delete element</button>
                </div>
              )}
            </>
          )}

          {tab === "style" && active && (
            <>
              <p className="text-[12px] font-medium text-ink-soft">Effect · {active.name}</p>
              <div className="flex flex-wrap gap-2">
                {EFFECTS.map((e) => (
                  <button key={e.id} onClick={() => updClip(active.id, { effect: e.id })} className={`h-8 px-3 rounded-full text-[12px] border ${active.effect === e.id ? "bg-ink text-paper border-ink" : "border-line hover:border-ink"}`}>{e.name}</button>
                ))}
              </div>
              <div className="pt-3 border-t border-line space-y-3">
                <Field label="Resolution"><select value={options.res} onChange={(e) => setOptions((o) => ({ ...o, res: e.target.value }))} className="w-full h-10 px-3 rounded-lg border border-line bg-paper text-[13px]">{RESOLUTIONS.map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}</select></Field>
                <Field label="FPS"><select value={options.fps} onChange={(e) => setOptions((o) => ({ ...o, fps: parseInt(e.target.value) }))} className="w-full h-10 px-3 rounded-lg border border-line bg-paper text-[13px]">{[24, 30, 60].map((f) => <option key={f} value={f}>{f}</option>)}</select></Field>
                <label className="flex items-center gap-2 text-[12px] cursor-pointer"><input type="checkbox" checked={options.keepAudio} onChange={(e) => setOptions((o) => ({ ...o, keepAudio: e.target.checked }))} /> Keep original audio</label>
              </div>
            </>
          )}

          {tab === "audio" && (
            <>
              <h3 className="font-medium text-[13px]">Background music</h3>
              <p className="text-[11px] text-muted -mt-2">Add a track and it’s mixed under your clips on export. Everything stays on your device.</p>
              {!music ? (
                <label className="block rounded-xl border-2 border-dashed border-line hover:border-ink p-5 text-center cursor-pointer text-muted hover:text-ink">
                  <Icon name="audio" className="w-6 h-6 mx-auto mb-1" /><span className="text-[12px]">Add audio file</span>
                  <input type="file" accept="audio/*" className="hidden" onChange={(e) => { const f = e.target.files[0]; if (f) setMusic({ file: f, name: f.name, volume: 0.5 }); }} />
                </label>
              ) : (
                <div className="rounded-xl border border-line p-3 space-y-3">
                  <div className="flex items-center justify-between gap-2"><span className="text-[12px] truncate">🎵 {music.name}</span><button onClick={() => setMusic(null)} className="text-[12px] text-accent">Remove</button></div>
                  <Slider label="Music volume" value={Math.round(music.volume * 100)} min={0} max={100} onChange={(v) => setMusic((m) => ({ ...m, volume: v / 100 }))} />
                  <p className="text-[10px] text-muted">Preview plays your clip audio; music is blended in on export.</p>
                </div>
              )}
            </>
          )}
        </div>

        {/* ============ STAGE + TRANSPORT + TIMELINE ============ */}
        <div className="flex flex-col min-w-0">
          {/* stage */}
          <div className="bg-film p-4 grid place-items-center">
            <div ref={stageRef} className="relative w-full bg-black rounded-lg overflow-hidden select-none" style={{ aspectRatio: `${res.w} / ${res.h}`, maxHeight: "48vh" }} onPointerDown={() => setSel(null)}>
              <video ref={videoRef} playsInline className="absolute inset-0 w-full h-full object-contain" style={{ filter: active ? effectById(active.effect).css : "none" }} />
              {/* graphics overlays */}
              {visibleOvs.map((o) => (
                <StageEl key={o.id} o={o} kind="overlay" selected={sel?.kind === "overlay" && sel.id === o.id} stageRef={stageRef} onDown={onOvDown} />
              ))}
              {/* dynamic captions (animate on entry) */}
              {visibleCaps.map((c) => (
                <StageEl key={`${c.id}-${Math.floor(playhead - c.start < 0.4 ? 0 : 1)}`} o={c} kind="caption" selected={sel?.kind === "caption" && sel.id === c.id} stageRef={stageRef} onDown={onOvDown} animate={playhead - c.start < 0.5} />
              ))}
            </div>
          </div>

          {/* transport + clip toolbar (pro NLE bar) */}
          <div className="relative flex items-center gap-1.5 px-3 h-12 bg-film text-film-paper">
            <button onClick={toggle} title="Play / Pause (Space)" className="w-9 h-9 rounded-full bg-film-paper text-film grid place-items-center hover:bg-accent hover:text-white transition-colors shrink-0">
              <Icon name={playing ? "pause" : "play"} className="w-4 h-4" />
            </button>
            <span className="text-[12px] tabular-nums text-film-paper/80 w-[92px] shrink-0">{fmt(playhead)} <span className="text-film-paper/40">/ {fmt(total)}</span></span>
            <div className="w-px h-6 bg-film-paper/15 mx-0.5 shrink-0" />
            <div className="flex items-center gap-0.5 overflow-x-auto">
              <ToolBtn icon="razor" label="Split" hint="S" onClick={splitAtPlayhead} />
              <ToolBtn icon={active?.muted ? "mute" : "volume"} label={active?.muted ? "Unmute" : "Mute"} hint="M" on={active?.muted} onClick={() => active && toggleMute(active.id)} />
              <ToolBtn icon="duplicate" label="Duplicate" hint="⇧D" onClick={() => active && duplicateClip(active.id)} />
              <ToolBtn icon="trash" label="Delete" hint="⌫" onClick={() => active && removeClip(active.id)} />
            </div>
            <div className="ml-auto flex items-center gap-3 shrink-0">
              <button onClick={() => setShowKeys((v) => !v)} title="Keyboard shortcuts" className={`transition-colors ${showKeys ? "text-film-paper" : "text-film-paper/50 hover:text-film-paper"}`}><Icon name="keyboard" className="w-4 h-4" /></button>
              <div className="flex items-center gap-1.5 text-film-paper/50"><Icon name="search" className="w-3.5 h-3.5" /><input type="range" min="16" max="140" value={pxPerSec} onChange={(e) => setPxPerSec(parseInt(e.target.value))} className="w-20 sm:w-24" title="Zoom timeline" /></div>
            </div>
            {showKeys && (
              <div className="absolute right-3 top-12 z-30 w-60 rounded-xl border border-line bg-paper text-ink shadow-xl p-3 text-[12px]">
                <p className="font-medium mb-2">Keyboard shortcuts</p>
                {[["Space", "Play / pause"], ["S", "Split at playhead"], ["M", "Mute / unmute clip"], ["⇧ D", "Duplicate clip"], ["⌫ / Del", "Delete clip"], ["← / →", "Nudge 1 frame"], ["⇧ ← / →", "Nudge 1 second"], ["Home / End", "Jump to start / end"]].map(([k, d]) => (
                  <div key={k} className="flex items-center justify-between py-0.5"><span className="text-muted">{d}</span><kbd className="px-1.5 py-0.5 rounded bg-paper-2 border border-line text-[10px]">{k}</kbd></div>
                ))}
              </div>
            )}
          </div>

          {/* multi-track timeline (pro dark) */}
          <div className="p-3 overflow-x-auto bg-film text-film-paper border-t border-film-paper/10">
            <div style={{ width: trackW, minWidth: "100%" }}>
              {/* ruler */}
              <div className="relative h-5 mb-1 cursor-pointer" onClick={(e) => { const r = e.currentTarget.getBoundingClientRect(); seekTo((e.clientX - r.left) / pxPerSec); }}>
                {ticks.map((s) => (
                  <div key={s} className="absolute top-0 flex flex-col items-start" style={{ left: s * pxPerSec }}>
                    <div className="w-px h-2 bg-film-paper/25" /><span className="text-[9px] text-film-paper/40 leading-none mt-0.5">{s}s</span>
                  </div>
                ))}
              </div>

              <div className="relative">
                {/* playhead */}
                <div className="vx-playhead absolute top-0 bottom-0 w-0.5 bg-accent z-20 pointer-events-none" style={{ left: playhead * pxPerSec }}>
                  <div className="absolute -top-0.5 -left-[3px] w-2 h-2 rounded-full bg-accent" />
                </div>

                {/* VIDEO track */}
                <Track label="Video" icon="video">
                  <div className="flex gap-0.5 h-12">
                    {clips.map((c, i) => (
                      <div key={c.id} onClick={() => seekTo(offsets[i])} title={c.name}
                        className={`relative h-full rounded-md overflow-hidden border-2 cursor-pointer shrink-0 ${curIdx === i ? "border-accent" : "border-transparent"}`}
                        style={{ width: Math.max(32, durs[i] * pxPerSec), backgroundImage: c.thumb ? `url(${c.thumb})` : "none", backgroundSize: "cover", backgroundColor: "#14110d" }}>
                        {c.muted && <span className="absolute inset-0 bg-film/50 pointer-events-none" />}
                        <span className="absolute inset-x-0 bottom-0 bg-black/55 text-paper text-[9px] px-1 truncate">{c.name}</span>
                        <button onClick={(e) => { e.stopPropagation(); toggleMute(c.id); }} title={c.muted ? "Unmute clip" : "Mute clip"}
                          className={`absolute top-0.5 left-0.5 w-4 h-4 rounded grid place-items-center z-10 ${c.muted ? "bg-accent text-white" : "bg-black/50 text-paper hover:bg-black/75"}`}>
                          <Icon name={c.muted ? "mute" : "volume"} className="w-2.5 h-2.5" />
                        </button>
                        <span className="absolute top-0.5 right-0.5 flex gap-0.5">
                          <button onClick={(e) => { e.stopPropagation(); moveClip(c.id, -1); }} disabled={i === 0} className="w-4 h-4 rounded bg-black/50 text-paper text-[10px] grid place-items-center disabled:opacity-30">‹</button>
                          <button onClick={(e) => { e.stopPropagation(); moveClip(c.id, 1); }} disabled={i === clips.length - 1} className="w-4 h-4 rounded bg-black/50 text-paper text-[10px] grid place-items-center disabled:opacity-30">›</button>
                          <button onClick={(e) => { e.stopPropagation(); removeClip(c.id); }} className="w-4 h-4 rounded bg-black/50 text-paper text-[10px] grid place-items-center hover:bg-accent">×</button>
                        </span>
                        {i < clips.length - 1 && options.transition !== "none" && <span className="absolute -right-1 top-1/2 -translate-y-1/2 z-10 w-3.5 h-3.5 rounded-full bg-accent text-paper grid place-items-center text-[8px]">⇄</span>}
                      </div>
                    ))}
                  </div>
                </Track>

                {/* CAPTIONS track */}
                <Track label="Captions" icon="text">
                  <div className="relative h-7">
                    {captions.map((c) => (
                      <button key={c.id} onClick={() => { setSel({ kind: "caption", id: c.id }); seekTo(c.start); }}
                        className={`absolute top-0 h-7 rounded-md px-1.5 text-[10px] truncate text-left border ${sel?.kind === "caption" && sel.id === c.id ? "bg-accent text-paper border-accent" : "bg-ink/85 text-paper border-ink"}`}
                        style={{ left: c.start * pxPerSec, width: Math.max(18, (c.end - c.start) * pxPerSec) }}>{c.text}</button>
                    ))}
                    {!captions.length && <span className="text-[10px] text-muted leading-7">No captions yet — add them in the Captions panel.</span>}
                  </div>
                </Track>

                {/* GRAPHICS track */}
                <Track label="Graphics" icon="design">
                  <div className="relative h-7">
                    {overlays.map((o) => (
                      <button key={o.id} onClick={() => setSel({ kind: "overlay", id: o.id })}
                        className={`absolute top-0 h-7 rounded-md px-1.5 text-[10px] truncate text-left border ${sel?.kind === "overlay" && sel.id === o.id ? "bg-accent text-paper border-accent" : "bg-paper border-line text-ink-soft"}`}
                        style={{ left: (o.start ?? 0) * pxPerSec, width: Math.max(18, ((o.end ?? total) - (o.start ?? 0)) * pxPerSec) }}>{o.type === "text" ? o.text : o.type}</button>
                    ))}
                    {!overlays.length && <span className="text-[10px] text-muted leading-7">Text & shapes appear here.</span>}
                  </div>
                </Track>

                {/* AUDIO track */}
                <Track label="Audio" icon="audio">
                  <div className="relative h-7">
                    {music ? (
                      <div className="absolute top-0 h-7 rounded-md px-2 text-[10px] leading-7 truncate bg-ok/15 border border-ok/40 text-ink-soft" style={{ left: 0, width: trackW }}>🎵 {music.name}</div>
                    ) : (
                      <button onClick={() => setTab("audio")} className="text-[10px] text-muted leading-7 hover:text-ink">+ Add audio</button>
                    )}
                  </div>
                </Track>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* ============ EXPORT OVERLAY ============ */}
      {showExport && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-ink/60 p-4" onClick={() => !exporting && setShowExport(false)}>
          <div className="w-full max-w-md rounded-2xl border border-ink bg-ink text-paper p-6" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-4"><h3 className="font-medium">Export MP4</h3>{!exporting && <button onClick={() => setShowExport(false)} className="text-paper/60 hover:text-paper"><Icon name="close" className="w-4 h-4" /></button>}</div>
            {!exporting && !result && <><Button variant="accent" className="w-full" onClick={doExport}>Render {fmt(total)} · {res.name}</Button><p className="text-[11px] text-paper/50 mt-3 text-center">Rendered in your browser with ffmpeg.wasm. First run loads the engine (~32 MB), then cached.</p></>}
            {exporting && (<div><p className="text-[13px] mb-3">{stageMsg}</p><div className="h-1.5 rounded-full bg-paper/20 overflow-hidden"><div className="h-full bg-accent transition-all" style={{ width: `${Math.round(progress * 100)}%` }} /></div><p className="text-[11px] text-paper/50 mt-2">{Math.round(progress * 100)}%</p></div>)}
            {result && !exporting && (<div><video src={result} controls className="w-full rounded-lg mb-3" /><a href={result} download="mediabytez-edit.mp4"><Button variant="accent" className="w-full"><Icon name="download" className="w-4 h-4" /> Download MP4 ({(resultSize / 1e6).toFixed(1)} MB)</Button></a><button onClick={() => { setResult(null); }} className="w-full mt-2 text-[12px] text-paper/60 hover:text-paper">Render again</button></div>)}
            {err && <p className="text-[12px] text-accent-soft mt-3">{err}</p>}
          </div>
        </div>
      )}
    </div>
  );
}

// ---------- stage element (overlay or caption) ----------
function StageEl({ o, kind, selected, stageRef, onDown, animate }) {
  const animClass = animate ? (o.anim === "fade" ? "cap-fade" : o.anim === "rise" ? "cap-rise" : "cap-pop") : "";
  if (o.type === "text") {
    const px = o.size * (stageRef.current?.clientHeight || 360);
    const text = o.upper && typeof o.text === "string" ? o.text.toUpperCase() : o.text;
    return (
      <div onPointerDown={(e) => onDown(e, kind, o.id, "move")}
        className={`absolute cursor-move ${animClass} ${selected ? "outline outline-2 outline-accent" : ""}`}
        style={{ left: `${o.x * 100}%`, top: `${o.y * 100}%`, transform: "translate(-50%,-50%)", whiteSpace: "nowrap" }}>
        <span style={{ fontSize: `${px}px`, fontFamily: o.font, fontWeight: o.weight, color: o.color, background: o.bg && o.bgColor && o.bgColor !== "transparent" ? o.bgColor : "transparent", padding: o.bg ? "0.08em 0.3em" : 0, borderRadius: "0.18em", WebkitTextStroke: o.stroke ? `${Math.max(1, px * 0.03)}px ${o.stroke}` : undefined, paintOrder: "stroke fill", lineHeight: 1.1 }}>{text}</span>
        {selected && <span onPointerDown={(e) => onDown(e, kind, o.id, "resize")} className="absolute -right-1.5 -bottom-1.5 w-3.5 h-3.5 bg-accent rounded-full border-2 border-paper cursor-se-resize" />}
      </div>
    );
  }
  return (
    <div onPointerDown={(e) => onDown(e, kind, o.id, "move")}
      className={`absolute cursor-move ${selected ? "outline outline-2 outline-accent" : ""}`}
      style={{ left: `${(o.x - o.w / 2) * 100}%`, top: `${(o.y - o.h / 2) * 100}%`, width: `${o.w * 100}%`, height: `${o.h * 100}%` }}>
      <div style={{ width: "100%", height: "100%", background: o.type === "line" ? "transparent" : o.color, opacity: o.opacity, borderRadius: o.type === "ellipse" ? "50%" : 0, borderTop: o.type === "line" ? `4px solid ${o.color}` : "none", marginTop: o.type === "line" ? "50%" : 0 }} />
      {selected && <span onPointerDown={(e) => onDown(e, kind, o.id, "resize")} className="absolute -right-1.5 -bottom-1.5 w-3.5 h-3.5 bg-accent rounded-full border-2 border-paper cursor-se-resize" />}
    </div>
  );
}

function ToolBtn({ icon, label, hint, on, onClick }) {
  return (
    <button onClick={onClick} title={`${label}${hint ? ` (${hint})` : ""}`}
      className={`h-9 px-2 rounded-lg grid place-items-center text-[11px] gap-0.5 transition-colors ${on ? "bg-accent text-white" : "text-film-paper/80 hover:bg-film-paper/10"}`}>
      <Icon name={icon} className="w-4 h-4" />
    </button>
  );
}

function Track({ label, icon, children }) {
  return (
    <div className="flex items-stretch gap-2 mb-1.5">
      <div className="w-16 shrink-0 flex items-center gap-1 text-[10px] text-film-paper/45"><Icon name={icon} className="w-3.5 h-3.5" /> {label}</div>
      <div className="flex-1 min-w-0 rounded-lg bg-black/25 border border-film-paper/10 p-1">{children}</div>
    </div>
  );
}

function Slider({ label, value, min, max, onChange }) {
  return (<div><div className="flex justify-between text-[12px] text-ink-soft mb-1.5"><span>{label}</span><span>{value}</span></div><input type="range" min={min} max={max} value={value} onChange={(e) => onChange(parseFloat(e.target.value))} className="w-full" /></div>);
}
function TimeRange({ el, total, upd }) {
  return (
    <div className="grid grid-cols-2 gap-2">
      <label className="text-[11px] text-muted">Show from<input type="number" min="0" step="0.5" value={el.start} onChange={(e) => upd({ start: parseFloat(e.target.value) || 0 })} className="w-full h-8 px-2 rounded border border-line bg-paper text-[12px] mt-1" /></label>
      <label className="text-[11px] text-muted">to (s)<input type="number" min="0" step="0.5" value={el.end} onChange={(e) => upd({ end: parseFloat(e.target.value) || 0 })} className="w-full h-8 px-2 rounded border border-line bg-paper text-[12px] mt-1" /></label>
    </div>
  );
}
