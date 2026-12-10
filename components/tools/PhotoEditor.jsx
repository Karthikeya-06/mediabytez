"use client";

import { useState, useRef, useEffect, useCallback } from "react";
import { FileDrop, Button } from "@/components/ui/Primitives";
import Icon from "@/components/ui/Icon";
import { loadImage, canvasToBlob } from "@/lib/img";

let _id = 0;
const uid = () => ++_id;

const DEFAULT_ADJ = { brightness: 100, contrast: 100, saturate: 100, blur: 0, sepia: 0, grayscale: 0, hue: 0, vignette: false };

const FILTERS = [
  { id: "none", name: "Original", adj: {} },
  { id: "bw", name: "B&W", adj: { grayscale: 100 } },
  { id: "sepia", name: "Sepia", adj: { sepia: 80, contrast: 105 } },
  { id: "vivid", name: "Vivid", adj: { saturate: 160, contrast: 110 } },
  { id: "cool", name: "Cool", adj: { hue: 190, saturate: 115 } },
  { id: "warm", name: "Warm", adj: { sepia: 25, saturate: 125, brightness: 104 } },
  { id: "fade", name: "Fade", adj: { contrast: 88, saturate: 80, brightness: 108 } },
  { id: "noir", name: "Noir", adj: { grayscale: 100, contrast: 135, brightness: 95 } },
  { id: "dream", name: "Dream", adj: { blur: 1.2, saturate: 130, brightness: 106 } },
];

const RATIOS = [["free", "Free", 0], ["1:1", "1:1", 1], ["4:5", "4:5", 0.8], ["16:9", "16:9", 16 / 9], ["9:16", "9:16", 9 / 16]];
const FONTS = ["Inter", "Georgia", "Impact", "Courier New", "Fraunces"];

function filterStr(a) {
  return `brightness(${a.brightness}%) contrast(${a.contrast}%) saturate(${a.saturate}%) blur(${a.blur}px) sepia(${a.sepia}%) grayscale(${a.grayscale}%) hue-rotate(${a.hue}deg)`;
}

export default function PhotoEditor() {
  const [img, setImg] = useState(null); // {url,w,h}
  const [adj, setAdj] = useState(DEFAULT_ADJ);
  const [filterId, setFilterId] = useState("none");
  const [tab, setTab] = useState("adjust");
  const [els, setEls] = useState([]);
  const [selId, setSelId] = useState(null);
  const [crop, setCrop] = useState({ x: 0.1, y: 0.1, w: 0.8, h: 0.8 });
  const [cropRatio, setCropRatio] = useState(0);
  const [result, setResult] = useState(null);
  const imgElRef = useRef(null);
  const stageRef = useRef(null);
  const drag = useRef(null);

  const onFiles = async (files) => {
    const f = files[0];
    const { img: el, url } = await loadImage(f);
    imgElRef.current = el;
    setImg({ url, w: el.naturalWidth, h: el.naturalHeight, name: f.name });
    setAdj(DEFAULT_ADJ); setEls([]); setSelId(null); setResult(null); setFilterId("none");
  };

  const applyFilter = (fid) => {
    const f = FILTERS.find((x) => x.id === fid);
    setFilterId(fid);
    setAdj({ ...DEFAULT_ADJ, ...f.adj, vignette: adj.vignette });
  };

  // re-bake base image (rotate/flip/crop) into a new url
  const rebake = async (drawFn, newW, newH) => {
    const canvas = document.createElement("canvas");
    canvas.width = newW; canvas.height = newH;
    const ctx = canvas.getContext("2d");
    drawFn(ctx);
    const blob = await canvasToBlob(canvas, "image/png");
    const url = URL.createObjectURL(blob);
    const el = new Image();
    await new Promise((r) => { el.onload = r; el.src = url; });
    imgElRef.current = el;
    setImg({ url, w: newW, h: newH, name: img.name });
    setResult(null);
  };

  const rotate = (deg) => {
    const el = imgElRef.current;
    const swap = Math.abs(deg) === 90;
    rebake((ctx) => {
      ctx.translate((swap ? el.height : el.width) / 2, (swap ? el.width : el.height) / 2);
      ctx.rotate((deg * Math.PI) / 180);
      ctx.drawImage(el, -el.width / 2, -el.height / 2);
    }, swap ? el.height : el.width, swap ? el.width : el.height);
  };
  const flip = (h) => {
    const el = imgElRef.current;
    rebake((ctx) => {
      ctx.translate(h ? el.width : 0, h ? 0 : el.height);
      ctx.scale(h ? -1 : 1, h ? 1 : -1);
      ctx.drawImage(el, 0, 0);
    }, el.width, el.height);
  };
  const applyCrop = () => {
    const el = imgElRef.current;
    const sx = crop.x * el.width, sy = crop.y * el.height, sw = crop.w * el.width, sh = crop.h * el.height;
    rebake((ctx) => ctx.drawImage(el, sx, sy, sw, sh, 0, 0, sw, sh), Math.round(sw), Math.round(sh));
    setTab("adjust");
  };

  const setCropR = (r) => {
    setCropRatio(r);
    if (!r) return;
    let w = 0.8, h = 0.8;
    const boxR = (w * img.w) / (h * img.h);
    if (boxR > r) w = (h * img.h * r) / img.w; else h = (w * img.w / r) / img.h;
    setCrop({ x: (1 - w) / 2, y: (1 - h) / 2, w, h });
  };

  // elements
  const addText = () => { const id = uid(); setEls((p) => [...p, { id, type: "text", x: 0.5, y: 0.5, text: "Double-click to edit", size: 0.08, color: "#ffffff", bg: false, bgColor: "#191714", font: "Inter", weight: 700 }]); setSelId(id); setTab("text"); };
  const addShape = (shape) => { const id = uid(); setEls((p) => [...p, { id, type: shape, x: 0.5, y: 0.5, w: 0.3, h: 0.2, color: "#b4512e", opacity: 1 }]); setSelId(id); setTab("shapes"); };
  const updEl = (id, patch) => setEls((p) => p.map((e) => (e.id === id ? { ...e, ...patch } : e)));
  const delEl = (id) => { setEls((p) => p.filter((e) => e.id !== id)); if (selId === id) setSelId(null); };
  const sel = els.find((e) => e.id === selId) || null;

  // drag/resize on stage
  const onElDown = (e, id, mode) => {
    e.preventDefault(); e.stopPropagation();
    setSelId(id);
    const rect = stageRef.current.getBoundingClientRect();
    const el = els.find((x) => x.id === id);
    drag.current = { id, mode, rect, startX: e.clientX, startY: e.clientY, el: { ...el } };
    window.addEventListener("pointermove", onDragMove);
    window.addEventListener("pointerup", onDragUp);
  };
  const onDragMove = (e) => {
    const d = drag.current; if (!d) return;
    const dx = (e.clientX - d.startX) / d.rect.width;
    const dy = (e.clientY - d.startY) / d.rect.height;
    if (d.mode === "move") updEl(d.id, { x: clamp(d.el.x + dx), y: clamp(d.el.y + dy) });
    else if (d.el.type === "text") updEl(d.id, { size: Math.max(0.02, d.el.size + dx * 0.3) });
    else updEl(d.id, { w: Math.max(0.03, d.el.w + dx), h: Math.max(0.03, d.el.h + dy) });
  };
  const onDragUp = () => { drag.current = null; window.removeEventListener("pointermove", onDragMove); window.removeEventListener("pointerup", onDragUp); };
  const clamp = (v) => Math.min(1, Math.max(0, v));

  // crop box drag
  const onCropDown = (e, mode) => {
    e.preventDefault(); e.stopPropagation();
    const rect = stageRef.current.getBoundingClientRect();
    drag.current = { mode: "crop-" + mode, rect, startX: e.clientX, startY: e.clientY, box: { ...crop } };
    window.addEventListener("pointermove", onCropMove);
    window.addEventListener("pointerup", onCropUp);
  };
  const onCropMove = (e) => {
    const d = drag.current; if (!d) return;
    const dx = (e.clientX - d.startX) / d.rect.width, dy = (e.clientY - d.startY) / d.rect.height;
    if (d.mode === "crop-move") setCrop({ ...d.box, x: Math.min(Math.max(0, d.box.x + dx), 1 - d.box.w), y: Math.min(Math.max(0, d.box.y + dy), 1 - d.box.h) });
    else {
      let w = Math.min(Math.max(0.05, d.box.w + dx), 1 - d.box.x);
      let h = cropRatio ? (w * img.w / cropRatio) / img.h : Math.min(Math.max(0.05, d.box.h + dy), 1 - d.box.y);
      h = Math.min(h, 1 - d.box.y);
      setCrop({ ...d.box, w, h });
    }
  };
  const onCropUp = () => { drag.current = null; window.removeEventListener("pointermove", onCropMove); window.removeEventListener("pointerup", onCropUp); };
  useEffect(() => () => { onDragUp(); onCropUp(); }, []); // eslint-disable-line

  const exportImage = async (type) => {
    const W = img.w, H = img.h;
    const canvas = document.createElement("canvas");
    canvas.width = W; canvas.height = H;
    const ctx = canvas.getContext("2d");
    if (type === "image/jpeg") { ctx.fillStyle = "#fff"; ctx.fillRect(0, 0, W, H); }
    ctx.filter = filterStr(adj);
    ctx.drawImage(imgElRef.current, 0, 0, W, H);
    ctx.filter = "none";
    if (adj.vignette) {
      const g = ctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.3, W / 2, H / 2, Math.max(W, H) * 0.75);
      g.addColorStop(0, "rgba(0,0,0,0)"); g.addColorStop(1, "rgba(0,0,0,0.55)");
      ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    }
    for (const el of els) {
      if (el.type === "text") {
        const fs = el.size * H;
        ctx.font = `${el.weight} ${fs}px ${el.font}, sans-serif`;
        ctx.textAlign = "center"; ctx.textBaseline = "middle";
        if (el.bg) {
          const m = ctx.measureText(el.text);
          const pad = fs * 0.35;
          ctx.fillStyle = el.bgColor;
          roundRect(ctx, el.x * W - m.width / 2 - pad, el.y * H - fs / 2 - pad * 0.6, m.width + pad * 2, fs + pad * 1.2, fs * 0.2);
          ctx.fill();
        }
        ctx.fillStyle = el.color;
        ctx.fillText(el.text, el.x * W, el.y * H);
      } else {
        ctx.globalAlpha = el.opacity;
        ctx.fillStyle = el.color;
        const x = (el.x - el.w / 2) * W, y = (el.y - el.h / 2) * H, w = el.w * W, h = el.h * H;
        if (el.type === "rect") ctx.fillRect(x, y, w, h);
        else if (el.type === "ellipse") { ctx.beginPath(); ctx.ellipse(el.x * W, el.y * H, w / 2, h / 2, 0, 0, Math.PI * 2); ctx.fill(); }
        else if (el.type === "line") { ctx.strokeStyle = el.color; ctx.lineWidth = Math.max(2, h * H * 0.2 / H); ctx.beginPath(); ctx.moveTo(x, el.y * H); ctx.lineTo(x + w, el.y * H); ctx.stroke(); }
        ctx.globalAlpha = 1;
      }
    }
    const blob = await canvasToBlob(canvas, type, 0.92);
    setResult({ url: URL.createObjectURL(blob), ext: type === "image/png" ? "png" : "jpg" });
  };

  if (!img) {
    return (
      <div>
        <FileDrop onFiles={onFiles} accept="image/*" label="Drop a photo to start editing" hint="JPEG, PNG or WebP — a full studio, all in your browser." />
        <div className="grid sm:grid-cols-4 gap-3 mt-8">
          {["Adjust & filter", "Crop & rotate", "Add text", "Shapes & stickers"].map((t) => (
            <div key={t} className="rounded-2xl border border-line p-4 text-[13px] text-ink-soft">{t}</div>
          ))}
        </div>
      </div>
    );
  }

  const TABS = [["adjust", "Adjust"], ["filters", "Filters"], ["crop", "Crop"], ["text", "Text"], ["shapes", "Shapes"]];

  return (
    <div className="grid lg:grid-cols-[64px_1fr_300px] gap-4">
      {/* Left rail */}
      <div className="flex lg:flex-col gap-2">
        {TABS.map(([id, label]) => (
          <button key={id} onClick={() => setTab(id)} title={label}
            className={`flex-1 lg:flex-none h-16 rounded-xl border grid place-items-center text-[10px] gap-1 transition-colors ${tab === id ? "bg-ink text-paper border-ink" : "border-line hover:border-ink"}`}>
            <Icon name={id === "crop" ? "grid" : id === "text" ? "text" : id === "shapes" ? "design" : id === "filters" ? "sparkle" : "image"} className="w-5 h-5" />
            {label}
          </button>
        ))}
      </div>

      {/* Stage */}
      <div>
        <div ref={stageRef} className="relative rounded-2xl overflow-hidden border border-line bg-paper-2 grid place-items-center select-none" style={{ minHeight: 320 }}>
          <img src={img.url} alt="" draggable={false} className="max-w-full max-h-[62vh] pointer-events-none block" style={{ filter: filterStr(adj) }} />
          {adj.vignette && <div className="absolute inset-0 pointer-events-none" style={{ background: "radial-gradient(ellipse at center, transparent 40%, rgba(0,0,0,0.55) 100%)" }} />}

          {/* overlay elements */}
          {tab !== "crop" && els.map((el) => (
            <div key={el.id} onPointerDown={(e) => onElDown(e, el.id, "move")}
              onDoubleClick={() => el.type === "text" && setSelId(el.id)}
              className={`absolute cursor-move ${selId === el.id ? "outline outline-2 outline-accent" : ""}`}
              style={el.type === "text"
                ? { left: `${el.x * 100}%`, top: `${el.y * 100}%`, transform: "translate(-50%,-50%)", whiteSpace: "nowrap" }
                : { left: `${(el.x - el.w / 2) * 100}%`, top: `${(el.y - el.h / 2) * 100}%`, width: `${el.w * 100}%`, height: `${el.h * 100}%` }}>
              {el.type === "text" ? (
                <span style={{ fontSize: `${el.size * (stageRef.current?.clientHeight || 400)}px`, fontFamily: el.font, fontWeight: el.weight, color: el.color, background: el.bg ? el.bgColor : "transparent", padding: el.bg ? "0.1em 0.3em" : 0, borderRadius: "0.2em" }}>{el.text}</span>
              ) : (
                <div style={{ width: "100%", height: "100%", background: el.type === "line" ? "transparent" : el.color, opacity: el.opacity, borderRadius: el.type === "ellipse" ? "50%" : 0, borderTop: el.type === "line" ? `4px solid ${el.color}` : "none", marginTop: el.type === "line" ? "50%" : 0 }} />
              )}
              {selId === el.id && (
                <span onPointerDown={(e) => onElDown(e, el.id, "resize")} className="absolute -right-1.5 -bottom-1.5 w-3.5 h-3.5 bg-accent rounded-full border-2 border-paper cursor-se-resize" />
              )}
            </div>
          ))}

          {/* crop overlay */}
          {tab === "crop" && (
            <>
              <div className="absolute inset-0 bg-ink/50 pointer-events-none" style={{ clipPath: `polygon(0 0,100% 0,100% 100%,0 100%,0 ${crop.y * 100}%,${crop.x * 100}% ${crop.y * 100}%,${crop.x * 100}% ${(crop.y + crop.h) * 100}%,${(crop.x + crop.w) * 100}% ${(crop.y + crop.h) * 100}%,${(crop.x + crop.w) * 100}% ${crop.y * 100}%,0 ${crop.y * 100}%)` }} />
              <div className="absolute border-2 border-paper cursor-move" style={{ left: `${crop.x * 100}%`, top: `${crop.y * 100}%`, width: `${crop.w * 100}%`, height: `${crop.h * 100}%` }} onPointerDown={(e) => onCropDown(e, "move")}>
                <span className="absolute -right-2 -bottom-2 w-4 h-4 bg-accent rounded-full border-2 border-paper cursor-se-resize" onPointerDown={(e) => onCropDown(e, "resize")} />
              </div>
            </>
          )}
        </div>
        <div className="flex items-center justify-between mt-3">
          <button onClick={() => setImg(null)} className="text-[12px] text-muted hover:text-ink">← New photo</button>
          <span className="text-[12px] text-muted">{img.w}×{img.h}</span>
        </div>
      </div>

      {/* Right panel */}
      <aside className="space-y-4">
        {tab === "adjust" && (
          <div className="rounded-2xl border border-line p-5 space-y-4">
            {[["brightness", "Brightness", 50, 150], ["contrast", "Contrast", 50, 150], ["saturate", "Saturation", 0, 200], ["blur", "Blur", 0, 10], ["hue", "Hue", 0, 360]].map(([k, l, min, max]) => (
              <Slider key={k} label={l} value={adj[k]} min={min} max={max} onChange={(v) => setAdj((a) => ({ ...a, [k]: v }))} />
            ))}
            <label className="flex items-center gap-2 text-[13px] cursor-pointer"><input type="checkbox" checked={adj.vignette} onChange={(e) => setAdj((a) => ({ ...a, vignette: e.target.checked }))} /> Vignette</label>
            <button onClick={() => setAdj(DEFAULT_ADJ)} className="text-[12px] text-muted hover:text-ink">Reset adjustments</button>
          </div>
        )}
        {tab === "filters" && (
          <div className="rounded-2xl border border-line p-5">
            <div className="grid grid-cols-3 gap-2">
              {FILTERS.map((f) => (
                <button key={f.id} onClick={() => applyFilter(f.id)} className={`rounded-lg overflow-hidden border text-[11px] ${filterId === f.id ? "border-accent" : "border-line"}`}>
                  <div className="h-12 bg-paper-2" style={{ filter: filterStr({ ...DEFAULT_ADJ, ...f.adj }), background: "linear-gradient(135deg,#b4512e,#14110d)" }} />
                  <div className="py-1">{f.name}</div>
                </button>
              ))}
            </div>
          </div>
        )}
        {tab === "crop" && (
          <div className="rounded-2xl border border-line p-5 space-y-4">
            <div className="flex flex-wrap gap-2">
              {RATIOS.map(([k, l, r]) => (
                <button key={k} onClick={() => setCropR(r)} className={`h-8 px-3 rounded-full text-[12px] border ${cropRatio === r ? "bg-ink text-paper border-ink" : "border-line hover:border-ink"}`}>{l}</button>
              ))}
            </div>
            <Button variant="accent" className="w-full" onClick={applyCrop}>Apply crop</Button>
            <div className="grid grid-cols-2 gap-2">
              <Button variant="ghost" onClick={() => rotate(-90)}>↺ Rotate</Button>
              <Button variant="ghost" onClick={() => rotate(90)}>↻ Rotate</Button>
              <Button variant="ghost" onClick={() => flip(true)}>⇆ Flip</Button>
              <Button variant="ghost" onClick={() => flip(false)}>⇅ Flip</Button>
            </div>
          </div>
        )}
        {tab === "text" && (
          <div className="rounded-2xl border border-line p-5 space-y-4">
            <Button variant="accent" className="w-full" onClick={addText}><Icon name="plus" className="w-4 h-4" /> Add text</Button>
            {sel && sel.type === "text" && (
              <div className="space-y-3">
                <textarea value={sel.text} onChange={(e) => updEl(sel.id, { text: e.target.value })} className="w-full h-16 p-2 rounded-lg border border-line bg-paper text-[13px] resize-none" />
                <Slider label="Size" value={Math.round(sel.size * 100)} min={2} max={30} onChange={(v) => updEl(sel.id, { size: v / 100 })} />
                <select value={sel.font} onChange={(e) => updEl(sel.id, { font: e.target.value })} className="w-full h-9 px-2 rounded-lg border border-line bg-paper text-[12px]">
                  {FONTS.map((f) => <option key={f}>{f}</option>)}
                </select>
                <div className="flex items-center gap-3">
                  <label className="text-[12px] flex items-center gap-1.5">Color<input type="color" value={sel.color} onChange={(e) => updEl(sel.id, { color: e.target.value })} className="w-8 h-8 rounded border border-line" /></label>
                  <label className="text-[12px] flex items-center gap-1.5"><input type="checkbox" checked={sel.bg} onChange={(e) => updEl(sel.id, { bg: e.target.checked })} /> BG</label>
                  {sel.bg && <input type="color" value={sel.bgColor} onChange={(e) => updEl(sel.id, { bgColor: e.target.value })} className="w-8 h-8 rounded border border-line" />}
                </div>
                <button onClick={() => delEl(sel.id)} className="text-[12px] text-accent">Delete element</button>
              </div>
            )}
          </div>
        )}
        {tab === "shapes" && (
          <div className="rounded-2xl border border-line p-5 space-y-4">
            <div className="grid grid-cols-3 gap-2">
              <Button variant="ghost" onClick={() => addShape("rect")}>▭</Button>
              <Button variant="ghost" onClick={() => addShape("ellipse")}>⬭</Button>
              <Button variant="ghost" onClick={() => addShape("line")}>━</Button>
            </div>
            {sel && sel.type !== "text" && (
              <div className="space-y-3">
                <label className="text-[12px] flex items-center gap-2">Color<input type="color" value={sel.color} onChange={(e) => updEl(sel.id, { color: e.target.value })} className="w-8 h-8 rounded border border-line" /></label>
                <Slider label="Opacity" value={Math.round(sel.opacity * 100)} min={10} max={100} onChange={(v) => updEl(sel.id, { opacity: v / 100 })} />
                <button onClick={() => delEl(sel.id)} className="text-[12px] text-accent">Delete element</button>
              </div>
            )}
          </div>
        )}

        {/* Export */}
        <div className="rounded-2xl border border-ink bg-ink text-paper p-5">
          {!result ? (
            <div className="grid grid-cols-2 gap-2">
              <Button variant="accent" onClick={() => exportImage("image/png")}>Export PNG</Button>
              <Button variant="dark" onClick={() => exportImage("image/jpeg")} className="border border-paper/20">Export JPG</Button>
            </div>
          ) : (
            <a href={result.url} download={`mediabytez-photo.${result.ext}`}>
              <Button variant="accent" className="w-full"><Icon name="download" className="w-4 h-4" /> Download .{result.ext}</Button>
            </a>
          )}
          {result && <button onClick={() => setResult(null)} className="w-full mt-2 text-[12px] text-paper/60 hover:text-paper">Keep editing</button>}
        </div>
      </aside>
    </div>
  );
}

function Slider({ label, value, min, max, onChange }) {
  return (
    <div>
      <div className="flex justify-between text-[12px] text-ink-soft mb-1.5"><span>{label}</span><span>{value}</span></div>
      <input type="range" min={min} max={max} value={value} onChange={(e) => onChange(parseFloat(e.target.value))} className="w-full" />
    </div>
  );
}
function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath(); ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
}
