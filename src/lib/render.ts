import type { ImageConfig, Scene, VideoConfig, Palette } from "@/lib/ai";

/* --------------------------------- helpers --------------------------------- */

export function rngFrom(seed: number) {
  let a = seed >>> 0;
  return () => {
    a += 0x6d2b79f5;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const RATIO_SIZE: Record<string, { w: number; h: number }> = {
  "1:1": { w: 1024, h: 1024 },
  "16:9": { w: 1280, h: 720 },
  "9:16": { w: 720, h: 1280 },
  "4:5": { w: 1024, h: 1280 },
};

export function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const im = new Image();
    im.crossOrigin = "anonymous";
    im.onload = () => resolve(im);
    im.onerror = () => reject(new Error("تعذّر تحميل الصورة"));
    im.src = src;
  });
}

export function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}

export function downloadText(text: string, filename: string, mime = "text/plain;charset=utf-8") {
  downloadBlob(new Blob([text], { type: mime }), filename);
}

export async function canvasToBlob(canvas: HTMLCanvasElement, type = "image/png", q = 0.94): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("فشل تحويل الصورة"))), type, q);
  });
}

function arabicFont(weight: number, size: number) {
  return `${weight} ${size}px Cairo, Tajawal, "Noto Sans Arabic", system-ui, sans-serif`;
}

function wrapText(ctx: CanvasRenderingContext2D, text: string, maxW: number): string[] {
  const words = text.split(/\s+/);
  const lines: string[] = [];
  let line = "";
  for (const w of words) {
    const test = line ? `${line} ${w}` : w;
    if (ctx.measureText(test).width > maxW && line) {
      lines.push(line);
      line = w;
    } else line = test;
  }
  if (line) lines.push(line);
  return lines;
}

/* ------------------------------ scene painting ------------------------------ */

function paintScene(
  ctx: CanvasRenderingContext2D,
  W: number,
  H: number,
  scene: ImageConfig["scene"],
  pal: Palette,
  r: () => number,
  detail = 1,
) {
  const g = ctx.createLinearGradient(0, 0, W * 0.35, H);
  g.addColorStop(0, pal.bg[0]);
  g.addColorStop(1, pal.bg[1]);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);

  const glow = ctx.createRadialGradient(W * 0.5, H * 0.42, 0, W * 0.5, H * 0.42, Math.max(W, H) * 0.62);
  glow.addColorStop(0, pal.glow + "55");
  glow.addColorStop(0.5, pal.glow + "18");
  glow.addColorStop(1, "transparent");
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, W, H);

  if (scene === "space") {
    for (let i = 0; i < 320 * detail; i++) {
      const x = r() * W, y = r() * H, s = r() * 2.4 * detail + 0.4;
      ctx.globalAlpha = 0.2 + r() * 0.8;
      ctx.fillStyle = i % 11 === 0 ? pal.accent : "#ffffff";
      ctx.fillRect(x, y, s, s);
    }
    ctx.globalAlpha = 1;
    for (let i = 0; i < 4; i++) {
      const cx = r() * W, cy = r() * H * 0.7, rad = (60 + r() * 180) * detail;
      const neb = ctx.createRadialGradient(cx, cy, 0, cx, cy, rad);
      neb.addColorStop(0, (i % 2 ? pal.accent2 : pal.accent) + "44");
      neb.addColorStop(1, "transparent");
      ctx.fillStyle = neb;
      ctx.beginPath();
      ctx.arc(cx, cy, rad, 0, 6.3);
      ctx.fill();
    }
    const px = W * (0.25 + r() * 0.5), py = H * (0.25 + r() * 0.25), pr = (70 + r() * 70) * detail;
    const planet = ctx.createRadialGradient(px - pr * 0.4, py - pr * 0.4, pr * 0.1, px, py, pr);
    planet.addColorStop(0, pal.accent);
    planet.addColorStop(0.55, pal.glow);
    planet.addColorStop(1, "#0a0714");
    ctx.fillStyle = planet;
    ctx.beginPath();
    ctx.arc(px, py, pr, 0, 6.3);
    ctx.fill();
    ctx.strokeStyle = pal.accent2 + "99";
    ctx.lineWidth = 3 * detail;
    ctx.beginPath();
    ctx.ellipse(px, py, pr * 1.7, pr * 0.42, -0.35, 0, 6.3);
    ctx.stroke();
  }

  if (scene === "city") {
    ctx.strokeStyle = pal.accent + "22";
    ctx.lineWidth = 1;
    for (let i = 0; i < 26; i++) {
      const y = H * 0.62 + i * i * 0.7 * detail;
      if (y > H) break;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(W, y);
      ctx.stroke();
    }
    for (let i = 0; i < 22; i++) {
      const x = (i / 22) * W + r() * 20;
      ctx.beginPath();
      ctx.moveTo(W / 2, H * 0.62);
      ctx.lineTo(x, H);
      ctx.strokeStyle = pal.accent2 + "16";
      ctx.stroke();
    }
    const layers = 3;
    for (let L = 0; L < layers; L++) {
      const baseY = H * (0.62 + L * 0.09);
      const alpha = 1 - L * 0.22;
      let x = -40;
      while (x < W + 40) {
        const w = (30 + r() * 70) * detail;
        const h = (60 + r() * 220) * detail * (1 - L * 0.2);
        ctx.fillStyle = `rgba(6,5,14,${alpha})`;
        ctx.fillRect(x, baseY - h, w, h + H);
        ctx.fillStyle = pal.accent + (L === 0 ? "cc" : "66");
        ctx.fillRect(x, baseY - h, w, 2.5 * detail);
        for (let wy = baseY - h + 12; wy < baseY - 8; wy += 16 * detail) {
          for (let wx = x + 6; wx < x + w - 8; wx += 13 * detail) {
            if (r() > 0.55) {
              ctx.fillStyle = r() > 0.7 ? pal.accent2 + "dd" : pal.glow + "bb";
              ctx.fillRect(wx, wy, 4 * detail, 6 * detail);
            }
          }
        }
        x += w + (6 + r() * 22) * detail;
      }
    }
  }

  if (scene === "mountains" || scene === "desert") {
    const sunY = H * (0.3 + r() * 0.12);
    const sunR = (70 + r() * 60) * detail;
    const sun = ctx.createRadialGradient(W * 0.5, sunY, 0, W * 0.5, sunY, sunR * 3);
    sun.addColorStop(0, pal.accent);
    sun.addColorStop(0.25, pal.glow + "88");
    sun.addColorStop(1, "transparent");
    ctx.fillStyle = sun;
    ctx.beginPath();
    ctx.arc(W * 0.5, sunY, sunR * 3, 0, 6.3);
    ctx.fill();
    ctx.fillStyle = pal.accent2;
    ctx.globalAlpha = 0.9;
    ctx.beginPath();
    ctx.arc(W * 0.5, sunY, sunR * 0.55, 0, 6.3);
    ctx.fill();
    ctx.globalAlpha = 1;

    const ridgeCount = scene === "desert" ? 4 : 5;
    for (let L = 0; L < ridgeCount; L++) {
      const baseY = H * (0.52 + L * 0.1);
      const amp = (H * (0.16 - L * 0.02)) / detail ** 0.3;
      ctx.beginPath();
      ctx.moveTo(0, H);
      ctx.lineTo(0, baseY);
      const step = W / (scene === "desert" ? 6 : 12);
      for (let x = 0; x <= W + step; x += step) {
        const y = baseY - Math.abs(Math.sin(x * 0.004 + L * 1.7 + r() * 0.3)) * amp - (scene === "desert" ? Math.sin(x * 0.01) * 12 * detail : 0);
        ctx.lineTo(x, y);
      }
      ctx.lineTo(W, H);
      ctx.closePath();
      ctx.fillStyle = `rgba(${scene === "desert" ? "46,26,8" : "8,6,18"},${0.42 + L * 0.16})`;
      ctx.fill();
      ctx.strokeStyle = (L % 2 ? pal.accent2 : pal.accent) + "55";
      ctx.lineWidth = 1.6 * detail;
      ctx.stroke();
    }
  }

  if (scene === "ocean") {
    const hy = H * 0.55;
    const sun = ctx.createRadialGradient(W * 0.5, hy - 40, 0, W * 0.5, hy - 40, W * 0.4);
    sun.addColorStop(0, pal.accent);
    sun.addColorStop(1, "transparent");
    ctx.fillStyle = sun;
    ctx.fillRect(0, 0, W, hy);
    ctx.fillStyle = "rgba(4,6,16,0.75)";
    ctx.fillRect(0, hy, W, H - hy);
    for (let i = 0; i < 90; i++) {
      const y = hy + r() * (H - hy);
      const w = (20 + r() * 220) * detail;
      ctx.fillStyle = (i % 3 === 0 ? pal.accent : pal.accent2) + (i % 2 ? "55" : "22");
      ctx.fillRect(W * 0.5 - w / 2 + (r() - 0.5) * W * 0.5, y, w, 2.4 * detail);
    }
  }

  if (scene === "abstract") {
    for (let i = 0; i < 16; i++) {
      const cx = r() * W, cy = r() * H, rad = (40 + r() * 260) * detail;
      ctx.beginPath();
      ctx.arc(cx, cy, rad, 0, 6.3);
      ctx.strokeStyle = (i % 2 ? pal.accent : pal.accent2) + "33";
      ctx.lineWidth = (1 + r() * 4) * detail;
      ctx.stroke();
    }
    for (let i = 0; i < 7; i++) {
      ctx.beginPath();
      const y0 = r() * H;
      ctx.moveTo(0, y0);
      for (let x = 0; x <= W; x += W / 24) ctx.lineTo(x, y0 + Math.sin(x * 0.006 + i) * (40 + i * 18) * detail);
      const grad = ctx.createLinearGradient(0, 0, W, 0);
      grad.addColorStop(0, "transparent");
      grad.addColorStop(0.5, (i % 2 ? pal.accent : pal.glow) + "88");
      grad.addColorStop(1, "transparent");
      ctx.strokeStyle = grad;
      ctx.lineWidth = (1.5 + r() * 3) * detail;
      ctx.stroke();
    }
  }
}

function paintEffects(
  ctx: CanvasRenderingContext2D,
  W: number,
  H: number,
  pal: Palette,
  cfg: { rays: boolean; grid: boolean; orbs: number; grain: number },
  r: () => number,
  detail = 1,
) {
  if (cfg.rays) {
    ctx.save();
    ctx.globalCompositeOperation = "screen";
    for (let i = 0; i < 7; i++) {
      const x = W * (0.15 + i * 0.12);
      const grad = ctx.createLinearGradient(x, 0, x + W * 0.08, H);
      grad.addColorStop(0, pal.accent + "2a");
      grad.addColorStop(1, "transparent");
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x + W * 0.05, 0);
      ctx.lineTo(x + W * 0.22, H);
      ctx.lineTo(x + W * 0.1, H);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }
  for (let i = 0; i < cfg.orbs; i++) {
    const x = r() * W, y = r() * H, rad = (2 + r() * 26) * detail;
    const bo = ctx.createRadialGradient(x, y, 0, x, y, rad);
    bo.addColorStop(0, (i % 3 === 0 ? pal.accent2 : pal.accent) + "aa");
    bo.addColorStop(1, "transparent");
    ctx.fillStyle = bo;
    ctx.beginPath();
    ctx.arc(x, y, rad, 0, 6.3);
    ctx.fill();
  }
  if (cfg.grid) {
    ctx.strokeStyle = "rgba(255,255,255,0.05)";
    ctx.lineWidth = 1;
    for (let x = 0; x < W; x += 48 * detail) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, H);
      ctx.stroke();
    }
    for (let y = 0; y < H; y += 48 * detail) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(W, y);
      ctx.stroke();
    }
  }
  const vg = ctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.3, W / 2, H / 2, Math.max(W, H) * 0.75);
  vg.addColorStop(0, "transparent");
  vg.addColorStop(1, "rgba(0,0,0,0.72)");
  ctx.fillStyle = vg;
  ctx.fillRect(0, 0, W, H);

  if (cfg.grain > 0) {
    ctx.globalAlpha = cfg.grain;
    for (let i = 0; i < 2600 * detail; i++) {
      ctx.fillStyle = r() > 0.5 ? "#ffffff" : "#000000";
      ctx.fillRect(r() * W, r() * H, 1.2 * detail, 1.2 * detail);
    }
    ctx.globalAlpha = 1;
  }
}

function paintType(ctx: CanvasRenderingContext2D, W: number, H: number, cfg: ImageConfig) {
  const pal = cfg.palette;
  const brand = "GAMEVERSE AI";
  ctx.textAlign = "right";
  ctx.direction = "rtl";

  if (cfg.style === "logo") {
    ctx.textAlign = "center";
    ctx.direction = "ltr";
    const s = Math.min(W, H);
    ctx.save();
    ctx.translate(W / 2, H * 0.42);
    ctx.strokeStyle = pal.accent;
    ctx.lineWidth = s * 0.022;
    ctx.shadowColor = pal.glow;
    ctx.shadowBlur = s * 0.09;
    ctx.beginPath();
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 - Math.PI / 2;
      const x = Math.cos(a) * s * 0.16;
      const y = Math.sin(a) * s * 0.16;
      i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
    }
    ctx.closePath();
    ctx.stroke();
    ctx.strokeStyle = pal.accent2;
    ctx.beginPath();
    ctx.arc(0, 0, s * 0.09, 0, 6.3);
    ctx.stroke();
    ctx.restore();
    ctx.fillStyle = "#fff";
    ctx.font = arabicFont(900, Math.min(W, H) * 0.1);
    ctx.shadowColor = pal.accent;
    ctx.shadowBlur = 30;
    ctx.fillText(cfg.title, W / 2, H * 0.7);
    ctx.shadowBlur = 0;
    ctx.font = arabicFont(600, Math.min(W, H) * 0.035);
    ctx.fillStyle = pal.accent;
    ctx.fillText(brand, W / 2, H * 0.78);
    return;
  }

  if (cfg.style === "character") {
    ctx.save();
    const cx = W * 0.5, base = H * 0.86, s = Math.min(W, H);
    ctx.shadowColor = pal.accent;
    ctx.shadowBlur = s * 0.08;
    ctx.fillStyle = "rgba(6,5,14,0.92)";
    ctx.beginPath();
    ctx.arc(cx, base - s * 0.42, s * 0.12, 0, 6.3);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(cx - s * 0.2, base);
    ctx.quadraticCurveTo(cx, base - s * 0.42, cx + s * 0.2, base);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = pal.accent;
    ctx.lineWidth = s * 0.012;
    ctx.stroke();
    ctx.restore();
    ctx.fillStyle = "#fff";
    ctx.font = arabicFont(900, Math.min(W, H) * 0.085);
    ctx.fillText(cfg.title, W - 48, H - 96);
    ctx.font = arabicFont(500, Math.min(W, H) * 0.032);
    ctx.fillStyle = pal.accent;
    ctx.fillText("شخصية مولّدة بالذكاء الاصطناعي", W - 48, H - 52);
    return;
  }

  // cover / thumbnail / wallpaper
  const bottom = ctx.createLinearGradient(0, H * 0.4, 0, H);
  bottom.addColorStop(0, "transparent");
  bottom.addColorStop(1, "rgba(3,2,8,0.94)");
  ctx.fillStyle = bottom;
  ctx.fillRect(0, H * 0.4, W, H * 0.6);

  const size = cfg.style === "thumbnail" ? 0.115 : cfg.style === "cover" ? 0.1 : 0.062;
  ctx.font = arabicFont(900, Math.min(W, H) * size);
  const lines = wrapText(ctx, cfg.title, W * 0.82);
  const lh = Math.min(W, H) * size * 1.16;
  let y = H - 70 - (lines.length - 1) * lh;

  if (cfg.typography === "neon") {
    ctx.shadowColor = pal.accent;
    ctx.shadowBlur = 34;
  }
  lines.forEach((ln, i) => {
    if (cfg.typography === "outline") {
      ctx.strokeStyle = pal.accent;
      ctx.lineWidth = 2.5;
      ctx.strokeText(ln, W - 48, y + i * lh);
      ctx.fillStyle = "rgba(255,255,255,0.92)";
    } else {
      const grad = ctx.createLinearGradient(W - 500, 0, W, 0);
      grad.addColorStop(0, "#ffffff");
      grad.addColorStop(1, pal.accent);
      ctx.fillStyle = grad;
    }
    ctx.fillText(ln, W - 48, y + i * lh);
  });
  ctx.shadowBlur = 0;

  ctx.fillStyle = pal.accent;
  ctx.fillRect(W - 48 - 190, y - lh * 1.9, 190, 5);
  ctx.font = arabicFont(700, Math.min(W, H) * 0.03);
  ctx.fillStyle = "rgba(255,255,255,0.72)";
  ctx.fillText(cfg.style === "cover" ? "غلاف رسمي · GameVerse AI" : cfg.style === "thumbnail" ? "صورة مصغرة · اضغط للمشاهدة" : "GAMEVERSE AI", W - 48, y - lh * 2.2);

  ctx.textAlign = "left";
  ctx.direction = "ltr";
  ctx.font = arabicFont(700, 18);
  ctx.fillStyle = "rgba(255,255,255,0.4)";
  ctx.fillText(brand, 26, H - 26);
}

/** يرسم لوحة فنية إجرائية كاملة من تكوين الصورة */
export function renderImage(canvas: HTMLCanvasElement, cfg: ImageConfig, scale = 1) {
  const size = RATIO_SIZE[cfg.ratio] ?? RATIO_SIZE["1:1"];
  const W = Math.round(size.w * scale);
  const H = Math.round(size.h * scale);
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d")!;
  ctx.clearRect(0, 0, W, H);
  const r = rngFrom(cfg.seed);
  paintScene(ctx, W, H, cfg.scene, cfg.palette, r, scale);
  paintEffects(ctx, W, H, cfg.palette, cfg, r, scale);
  paintType(ctx, W, H, cfg);
  return canvas;
}

/* ------------------------------- image editing ------------------------------- */

export type EditPreset = {
  id: string;
  label: string;
  filter: string;
  overlay?: { color: string | [string, string]; blend: GlobalCompositeOperation };
};

export const EDIT_PRESETS: EditPreset[] = [
  { id: "original", label: "أصلي", filter: "none" },
  {
    id: "neon",
    label: "نيون سيبراني",
    filter: "contrast(1.22) saturate(1.65) brightness(1.04)",
    overlay: { color: ["#e0339a", "#22d3ee"], blend: "overlay" },
  },
  {
    id: "violet",
    label: "بنفسجي حالم",
    filter: "saturate(1.25) contrast(1.08)",
    overlay: { color: ["#7c3aed", "#22d3ee"], blend: "color" },
  },
  {
    id: "cold",
    label: "أزرق بارد",
    filter: "saturate(0.92) brightness(1.06) contrast(1.1)",
    overlay: { color: ["#0ea5e9", "#38bdf8"], blend: "soft-light" },
  },
  {
    id: "gold",
    label: "ذهبي سينمائي",
    filter: "sepia(0.34) saturate(1.35) contrast(1.12)",
    overlay: { color: ["#f5b544", "#ff7a45"], blend: "soft-light" },
  },
  { id: "mono", label: "أبيض وأسود", filter: "grayscale(1) contrast(1.18) brightness(1.03)" },
  { id: "noir", label: "فيلم قديم", filter: "sepia(0.62) contrast(0.96) brightness(1.06)", overlay: { color: ["#3a2a12", "#000000"], blend: "multiply" } },
  {
    id: "infrared",
    label: "أشعة نيون",
    filter: "hue-rotate(280deg) saturate(1.9) contrast(1.2)",
    overlay: { color: ["#a855f7", "#22d3ee"], blend: "screen" },
  },
];

export type EditOptions = {
  preset: string;
  intensity: number; // 0..1
  glow: boolean;
  grain: number; // 0..0.12
  scanlines: boolean;
  vignette: number; // 0..1
  text: string;
  textColor: string;
  ratio: "original" | "1:1" | "16:9" | "9:16";
  maxSize?: number;
};

export const DEFAULT_EDIT: EditOptions = {
  preset: "neon",
  intensity: 0.55,
  glow: true,
  grain: 0.035,
  scanlines: false,
  vignette: 0.55,
  text: "",
  textColor: "#22d3ee",
  ratio: "original",
};

/** يطبّق تعديلًا حقيقيًا على صورة (فلتر + طبقات + نص) ويعيد رسمها في canvas */
export function applyEdit(canvas: HTMLCanvasElement, img: HTMLImageElement, o: EditOptions) {
  const preset = EDIT_PRESETS.find((p) => p.id === o.preset) ?? EDIT_PRESETS[0];
  const max = o.maxSize ?? 1400;
  let tw = img.naturalWidth;
  let th = img.naturalHeight;
  const target = o.ratio === "1:1" ? 1 : o.ratio === "16:9" ? 16 / 9 : o.ratio === "9:16" ? 9 / 16 : tw / th;
  const cur = tw / th;
  if (target > cur) th = Math.round(tw / target);
  else tw = Math.round(th * target);
  const scale = Math.min(1, max / Math.max(tw, th));
  const W = Math.max(2, Math.round(tw * scale));
  const H = Math.max(2, Math.round(th * scale));
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d")!;
  ctx.clearRect(0, 0, W, H);

  // قصّ وتغطية حسب الأبعاد المطلوبة
  const srcRatio = tw / th;
  const imgRatio = img.naturalWidth / img.naturalHeight;
  let sx = 0;
  let sy = 0;
  let sw = img.naturalWidth;
  let sh = img.naturalHeight;
  if (imgRatio > srcRatio) {
    sw = img.naturalHeight * srcRatio;
    sx = (img.naturalWidth - sw) / 2;
  } else {
    sh = img.naturalWidth / srcRatio;
    sy = (img.naturalHeight - sh) / 2;
  }

  ctx.save();
  if (preset.filter !== "none") ctx.filter = preset.filter;
  ctx.drawImage(img, sx, sy, sw, sh, 0, 0, W, H);
  ctx.restore();

  if (preset.overlay) {
    ctx.save();
    ctx.globalAlpha = Math.max(0, Math.min(1, o.intensity));
    ctx.globalCompositeOperation = preset.overlay.blend;
    const c = preset.overlay.color;
    if (Array.isArray(c)) {
      const g = ctx.createLinearGradient(0, 0, W, H);
      g.addColorStop(0, c[0]);
      g.addColorStop(1, c[1]);
      ctx.fillStyle = g;
    } else ctx.fillStyle = c;
    ctx.fillRect(0, 0, W, H);
    ctx.restore();
  }

  if (o.glow) {
    const r = rngFrom(Math.round(W * 7 + H));
    ctx.save();
    ctx.globalCompositeOperation = "screen";
    for (let i = 0; i < 3; i++) {
      const cx = W * (0.2 + r() * 0.6);
      const cy = H * (0.15 + r() * 0.5);
      const rad = Math.max(W, H) * (0.18 + r() * 0.2);
      const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, rad);
      g.addColorStop(0, (i % 2 ? "#22d3ee" : "#a855f7") + "55");
      g.addColorStop(1, "transparent");
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, W, H);
    }
    ctx.restore();
  }

  if (o.scanlines) {
    ctx.save();
    ctx.fillStyle = "rgba(255,255,255,0.06)";
    for (let y = 0; y < H; y += 4) ctx.fillRect(0, y, W, 1);
    ctx.restore();
  }

  if (o.grain > 0) {
    const r = rngFrom(99);
    ctx.save();
    ctx.globalAlpha = o.grain;
    for (let i = 0; i < (W * H) / 90; i++) {
      ctx.fillStyle = r() > 0.5 ? "#ffffff" : "#000000";
      ctx.fillRect(r() * W, r() * H, 1.4, 1.4);
    }
    ctx.restore();
  }

  if (o.vignette > 0) {
    const g = ctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.28, W / 2, H / 2, Math.max(W, H) * 0.72);
    g.addColorStop(0, "transparent");
    g.addColorStop(1, `rgba(0,0,0,${o.vignette})`);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
  }

  if (o.text.trim()) {
    const size = Math.min(W, H) * 0.085;
    ctx.save();
    ctx.direction = "rtl";
    ctx.textAlign = "right";
    ctx.font = arabicFont(900, size);
    ctx.shadowColor = o.textColor;
    ctx.shadowBlur = size * 0.5;
    const lines = wrapText(ctx, o.text.trim(), W * 0.86);
    lines.forEach((l, i) => {
      ctx.fillStyle = "#ffffff";
      ctx.fillText(l, W - size * 0.5, H - size * 1.1 - (lines.length - 1 - i) * size * 1.15);
    });
    ctx.shadowBlur = 0;
    ctx.fillStyle = o.textColor;
    ctx.fillRect(W - size * 0.5 - size * 2.4, H - size * (1.9 + lines.length * 1.15), size * 2.4, size * 0.09);
    ctx.font = arabicFont(700, size * 0.28);
    ctx.fillStyle = "rgba(255,255,255,0.65)";
    ctx.fillText("GAMEVERSE AI EDITOR", W - size * 0.5, H - size * 0.45);
    ctx.restore();
  }

  return { W, H, preset: preset.label };
}

/* -------------------------------- video frames ------------------------------- */

export function videoCanvasSize(cfg: VideoConfig) {
  const q = cfg.quality === "720p" ? 0.66 : cfg.quality === "2K" ? 1.6 : 1;
  const base = cfg.ratio === "9:16" ? { w: 1080, h: 1920 } : cfg.ratio === "1:1" ? { w: 1080, h: 1080 } : { w: 1920, h: 1080 };
  return { w: Math.round(base.w * q), h: Math.round(base.h * q) };
}

export function drawVideoFrame(
  ctx: CanvasRenderingContext2D,
  W: number,
  H: number,
  cfg: VideoConfig,
  time: number,
  images: Record<string, HTMLImageElement>,
) {
  let idx = 0;
  let acc = 0;
  for (let i = 0; i < cfg.scenes.length; i++) {
    if (time < acc + cfg.scenes[i].duration) {
      idx = i;
      break;
    }
    acc += cfg.scenes[i].duration;
    idx = i;
  }
  const scene: Scene = cfg.scenes[idx];
  const local = Math.max(0, time - acc);
  const p = Math.min(1, local / scene.duration);
  const r = rngFrom(cfg.seed + idx * 977);

  ctx.save();
  ctx.fillStyle = "#04030a";
  ctx.fillRect(0, 0, W, H);

  const img = scene.image ? images[scene.image] : null;
  if (img && img.complete && img.naturalWidth) {
    const scaleBase = Math.max(W / img.naturalWidth, H / img.naturalHeight);
    let scale = scaleBase;
    let ox = 0;
    let oy = 0;
    const e = p;
    if (scene.motion === "zoom-in") scale = scaleBase * (1 + e * 0.18);
    else if (scene.motion === "zoom-out") scale = scaleBase * (1.18 - e * 0.18);
    else if (scene.motion === "kenburns") scale = scaleBase * (1.04 + Math.sin(e * Math.PI) * 0.1);
    else if (scene.motion === "pan-left") ox = -e * W * 0.1;
    else if (scene.motion === "pan-right") ox = e * W * 0.1;
    else if (scene.motion === "tilt") oy = -e * H * 0.08;
    const dw = img.naturalWidth * scale;
    const dh = img.naturalHeight * scale;
    ctx.globalAlpha = 1;
    ctx.drawImage(img, (W - dw) / 2 + ox, (H - dh) / 2 + oy, dw, dh);
    ctx.fillStyle = "rgba(6,4,16,0.45)";
    ctx.fillRect(0, 0, W, H);
  } else {
    const mini: ImageConfig = {
      kind: "image",
      seed: cfg.seed + idx * 31,
      title: "",
      style: "wallpaper",
      palette: scene.palette,
      ratio: cfg.ratio,
      scene: idx % 3 === 0 ? "city" : idx % 3 === 1 ? "mountains" : "space",
      grain: 0.03,
      rays: true,
      grid: idx % 2 === 0,
      orbs: 22,
      typography: "minimal",
    };
    paintScene(ctx, W, H, mini.scene, scene.palette, r, W / 1000);
  }

  // particles
  if (scene.effects.particles) {
    for (let i = 0; i < 46; i++) {
      const x = (r() * W + time * 40 * (i % 3 === 0 ? 1 : -1)) % W;
      const y = (r() * H + time * 26 * (1 + (i % 4) * 0.3)) % H;
      ctx.fillStyle = (i % 4 === 0 ? scene.palette.accent2 : scene.palette.accent) + "99";
      const s = 1 + r() * 3;
      ctx.fillRect((x + W) % W, (y + H) % H, s, s);
    }
  }
  if (scene.effects.scanlines) {
    ctx.fillStyle = "rgba(255,255,255,0.05)";
    for (let y = 0; y < H; y += 4) ctx.fillRect(0, y, W, 1);
  }

  // title block
  const inP = Math.min(1, local / 0.6);
  const outP = Math.min(1, Math.max(0, (scene.duration - local) / 0.5));
  const alpha = Math.min(inP, outP);
  ctx.globalAlpha = alpha;
  const isVertical = cfg.ratio === "9:16";
  const pad = W * (isVertical ? 0.07 : 0.06);
  const grad = ctx.createLinearGradient(0, H * 0.55, 0, H);
  grad.addColorStop(0, "transparent");
  grad.addColorStop(1, "rgba(3,2,8,0.9)");
  ctx.fillStyle = grad;
  ctx.fillRect(0, H * 0.5, W, H * 0.5);

  ctx.textAlign = "right";
  ctx.direction = "rtl";
  const size = W * (isVertical ? 0.1 : 0.072);
  ctx.font = arabicFont(900, size);
  const lines = wrapText(ctx, scene.headline, W - pad * 2);
  const lh = size * 1.18;
  const baseY = H - pad * 2.1 - (lines.length - 1) * lh + (1 - alpha) * 26;
  ctx.shadowColor = scene.palette.glow;
  ctx.shadowBlur = 28;
  lines.forEach((ln, i) => {
    const g2 = ctx.createLinearGradient(W - pad - 400, 0, W - pad, 0);
    g2.addColorStop(0, "#ffffff");
    g2.addColorStop(1, scene.palette.accent);
    ctx.fillStyle = g2;
    ctx.fillText(ln, W - pad, baseY + i * lh);
  });
  ctx.shadowBlur = 0;
  ctx.font = arabicFont(600, W * 0.032);
  ctx.fillStyle = "rgba(255,255,255,0.75)";
  ctx.fillText(scene.subline, W - pad, baseY - lh * 1.15);
  ctx.fillStyle = scene.palette.accent;
  ctx.fillRect(W - pad - W * 0.16, baseY - lh * 1.55, W * 0.16, 4);
  ctx.globalAlpha = 1;

  // transitions
  const tr = 0.35;
  const rem = scene.duration - local;
  if (rem < tr && idx < cfg.scenes.length - 1) {
    const k = 1 - rem / tr;
    if (scene.transition === "fade") {
      ctx.fillStyle = `rgba(4,3,10,${k})`;
      ctx.fillRect(0, 0, W, H);
    } else if (scene.transition === "wipe") {
      ctx.fillStyle = "#04030a";
      ctx.fillRect(0, 0, W * k, H);
      ctx.fillStyle = scene.palette.accent;
      ctx.fillRect(W * k - 6, 0, 6, H);
    } else if (scene.transition === "slide") {
      ctx.save();
      ctx.translate(0, -H * k);
      ctx.fillStyle = "#04030a";
      ctx.fillRect(0, 0, W, H);
      ctx.restore();
    } else {
      for (let i = 0; i < 12; i++) {
        const bh = H / 12;
        ctx.fillStyle = i % 2 ? scene.palette.accent2 + "cc" : "#04030a";
        ctx.globalAlpha = k;
        ctx.fillRect(((r() - 0.5) * 60) * k, i * bh, W, bh);
      }
      ctx.globalAlpha = 1;
    }
  }
  if (scene.effects.flash && local < 0.22) {
    ctx.fillStyle = `rgba(255,255,255,${(1 - local / 0.22) * 0.5})`;
    ctx.fillRect(0, 0, W, H);
  }
  if (scene.effects.grain) {
    ctx.globalAlpha = 0.05;
    for (let i = 0; i < 900; i++) {
      ctx.fillStyle = r() > 0.5 ? "#fff" : "#000";
      ctx.fillRect(r() * W, r() * H, 1.5, 1.5);
    }
    ctx.globalAlpha = 1;
  }

  // progress bars
  const barY = H * 0.045;
  const gap = 6;
  const bw = (W - pad * 2 - gap * (cfg.scenes.length - 1)) / cfg.scenes.length;
  cfg.scenes.forEach((s, i) => {
    const x = pad + i * (bw + gap);
    ctx.fillStyle = "rgba(255,255,255,0.22)";
    ctx.fillRect(x, barY, bw, 3);
    const prog = i < idx ? 1 : i === idx ? p : 0;
    ctx.fillStyle = scene.palette.accent;
    ctx.fillRect(x, barY, bw * prog, 3);
  });
  ctx.textAlign = "left";
  ctx.direction = "ltr";
  ctx.font = arabicFont(700, W * 0.02);
  ctx.fillStyle = "rgba(255,255,255,0.55)";
  ctx.fillText("GAMEVERSE AI", pad, barY + W * 0.035);
  ctx.restore();
}

/** يعاين الفيديو داخل canvas عبر requestAnimationFrame */
export function previewVideo(
  canvas: HTMLCanvasElement,
  cfg: VideoConfig,
  images: Record<string, HTMLImageElement>,
  opts: { scale?: number; loop?: boolean; onTime?: (t: number) => void } = {},
) {
  const scale = opts.scale ?? 0.5;
  const size = videoCanvasSize(cfg);
  canvas.width = Math.round(size.w * scale);
  canvas.height = Math.round(size.h * scale);
  const ctx = canvas.getContext("2d")!;
  let raf = 0;
  let start = performance.now();
  let stopped = false;
  const loop = opts.loop ?? true;
  const frame = (now: number) => {
    if (stopped) return;
    let t = (now - start) / 1000;
    if (t >= cfg.durationSec) {
      if (loop) {
        start = now;
        t = 0;
      } else {
        t = cfg.durationSec - 0.001;
        drawVideoFrame(ctx, canvas.width, canvas.height, cfg, t, images);
        opts.onTime?.(cfg.durationSec);
        return;
      }
    }
    drawVideoFrame(ctx, canvas.width, canvas.height, cfg, t, images);
    opts.onTime?.(t);
    raf = requestAnimationFrame(frame);
  };
  raf = requestAnimationFrame(frame);
  return {
    stop() {
      stopped = true;
      cancelAnimationFrame(raf);
    },
    restart() {
      start = performance.now();
    },
  };
}

/** يسجّل الفيديو فعليًا إلى ملف WebM عبر MediaRecorder */
export async function recordVideo(
  cfg: VideoConfig,
  images: Record<string, HTMLImageElement>,
  onProgress?: (p: number) => void,
): Promise<Blob> {
  if (typeof MediaRecorder === "undefined") throw new Error("المتصفح لا يدعم تسجيل الفيديو (MediaRecorder)");
  const size = videoCanvasSize(cfg);
  const canvas = document.createElement("canvas");
  canvas.width = size.w;
  canvas.height = size.h;
  const ctx = canvas.getContext("2d")!;
  const stream = canvas.captureStream(30);
  const mime = ["video/webm;codecs=vp9", "video/webm;codecs=vp8", "video/webm"].find((m) => MediaRecorder.isTypeSupported(m));
  if (!mime) throw new Error("صيغة WebM غير مدعومة في هذا المتصفح");
  const rec = new MediaRecorder(stream, { mimeType: mime, videoBitsPerSecond: size.w > 1400 ? 9_000_000 : 5_000_000 });
  const chunks: BlobPart[] = [];
  rec.ondataavailable = (e) => e.data.size && chunks.push(e.data);
  const done = new Promise<Blob>((resolve) => {
    rec.onstop = () => resolve(new Blob(chunks, { type: mime }));
  });

  rec.start(200);
  const t0 = performance.now();
  await new Promise<void>((resolve) => {
    const tick = (now: number) => {
      const t = (now - t0) / 1000;
      drawVideoFrame(ctx, size.w, size.h, cfg, Math.min(t, cfg.durationSec - 0.001), images);
      onProgress?.(Math.min(1, t / cfg.durationSec));
      if (t >= cfg.durationSec) return resolve();
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  });
  rec.stop();
  stream.getTracks().forEach((tr) => tr.stop());
  return done;
}
