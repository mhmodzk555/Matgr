/**
 * GameVerse AI Engine
 * محرك توليد محلي حقيقي يعمل على الخادم: يحلل الوصف النصي ويستخرج النية
 * (النوع، الأسلوب، المزاج، الألوان) ثم يبني مشروعًا كاملاً قابلاً للتشغيل.
 * إذا توفرت مفاتيح مزوّدي API خارجيين في البيئة يتم استخدامها أولاً.
 */

export const CREDIT_COST: Record<string, number> = {
  game: 15,
  video: 12,
  music: 8,
  image: 4,
};

export type ProviderState = { name: string; envKey: string; active: boolean; use: string };

export function providers(): ProviderState[] {
  const has = (k: string) => Boolean(process.env[k] && process.env[k]!.length > 8);
  return [
    { name: "OpenAI", envKey: "OPENAI_API_KEY", active: has("OPENAI_API_KEY"), use: "نصوص، سيناريوهات، كلمات أغانٍ، صور" },
    { name: "Stability AI", envKey: "STABILITY_API_KEY", active: has("STABILITY_API_KEY"), use: "توليد الصور عالية الدقة" },
    { name: "Replicate", envKey: "REPLICATE_API_TOKEN", active: has("REPLICATE_API_TOKEN"), use: "نماذج الفيديو والصوت" },
    { name: "ElevenLabs", envKey: "ELEVENLABS_API_KEY", active: has("ELEVENLABS_API_KEY"), use: "الأصوات والتعليق الصوتي" },
    {
      name: "GameVerse Local Engine",
      envKey: "—",
      active: true,
      use: "محرك احتياطي محلي يعمل دائمًا: كود ألعاب، ألحان، لوحات قصصية، فن إجرائي",
    },
  ];
}

/* ---------------------------------- utils --------------------------------- */

export function seedFrom(text: string): number {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a += 0x6d2b79f5;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const pick = <T,>(r: () => number, arr: T[]): T => arr[Math.floor(r() * arr.length) % arr.length];
const between = (r: () => number, a: number, b: number) => a + r() * (b - a);
function shuffle<T>(r: () => number, arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
const intBetween = (r: () => number, a: number, b: number) => Math.round(between(r, a, b));

const has = (s: string, list: string[]) => list.some((k) => s.includes(k));

/* --------------------------------- palettes -------------------------------- */

export type Palette = { name: string; bg: [string, string]; accent: string; accent2: string; glow: string };

const PALETTES: { keys: string[]; p: Palette }[] = [
  {
    keys: ["نيون", "neon", "سايبر", "cyber", "مستقبل", "future", "فضاء", "space", "ليل"],
    p: { name: "نيون سيبراني", bg: ["#07030f", "#1b0736"], accent: "#22d3ee", accent2: "#e0339a", glow: "#7c3aed" },
  },
  {
    keys: ["بنفسج", "purple", "سحر", "magic", "خيال", "fantasy", "تنين", "dragon", "قلعة", "castle", "مملكة"],
    p: { name: "بنفسج سحري", bg: ["#0b0518", "#2a0f4d"], accent: "#a855f7", accent2: "#38bdf8", glow: "#c084fc" },
  },
  {
    keys: ["صحراء", "desert", "رمل", "sand", "ذهب", "gold", "عربي", "خليج", "بدوي"],
    p: { name: "ذهبي صحراوي", bg: ["#150c04", "#4a2a08"], accent: "#f5b544", accent2: "#ff7a45", glow: "#ffd479" },
  },
  {
    keys: ["حرب", "war", "دم", "blood", "عسكري", "military", "زومبي", "zombie", "رعب", "horror", "مظلم", "dark"],
    p: { name: "أحمر قتالي", bg: ["#0d0306", "#3d0a12"], accent: "#ff3b5c", accent2: "#ff9f1c", glow: "#ff2d55" },
  },
  {
    keys: ["طبيعة", "nature", "غابة", "forest", "بحر", "sea", "سلام", "calm", "أخضر", "green", "هادئ"],
    p: { name: "أخضر طبيعي", bg: ["#04120c", "#0d3b28"], accent: "#3ddc97", accent2: "#8ee6ff", glow: "#22c55e" },
  },
  {
    keys: ["أزرق", "blue", "تقني", "tech", "احتراف", "pro", "شركة", "رسمي", "corporate"],
    p: { name: "أزرق تقني", bg: ["#03080f", "#0b2545"], accent: "#38bdf8", accent2: "#818cf8", glow: "#0ea5e9" },
  },
];

export function detectPalette(text: string, rnd: () => number): Palette {
  const lower = text.toLowerCase();
  for (const entry of PALETTES) if (has(lower, entry.keys)) return entry.p;
  return pick(rnd, PALETTES.map((e) => e.p));
}

/* ------------------------------ image generator ----------------------------- */

export type ImageConfig = {
  kind: "image";
  seed: number;
  title: string;
  style: "cover" | "logo" | "thumbnail" | "wallpaper" | "character";
  palette: Palette;
  ratio: "1:1" | "16:9" | "9:16" | "4:5";
  scene: "city" | "mountains" | "space" | "abstract" | "desert" | "ocean";
  grain: number;
  rays: boolean;
  grid: boolean;
  orbs: number;
  typography: "bold" | "outline" | "neon" | "minimal";
};

const STOPWORDS = new Set([
  "أغنية", "اغنية", "أغانى", "موسيقى", "موسيقا", "لحن", "ألحان", "كلمات", "فيديو", "فيديوهات", "مقطع", "صورة", "صور",
  "غلاف", "شعار", "خلفية", "لعبة", "ألعاب", "تطبيق", "برنامج", "عن", "في", "من", "إلى", "على", "مع", "هذا", "هذه",
  "أريد", "اريد", "أنشئ", "انشئ", "اصنع", "اجعل", "لي", "ليها", "الذي", "التي", "كما", "بين", "حتى", "كان", "كانت",
  "song", "music", "video", "image", "picture", "photo", "game", "app", "about", "with", "from", "the", "and", "for",
  "create", "generate", "make", "please", "cover", "logo", "youtube", "shorts",
  "shooter", "racer", "platformer", "explorer", "cinematic", "trailer", "neon", "نيون", "مستقبلية", "مستقبلي",
]);

export function keywords(prompt: string): string[] {
  return prompt
    .trim()
    .replace(/[.،!؟?:؛]+/g, " ")
    .split(/\s+/)
    .filter((w) => w.length > 2 && !STOPWORDS.has(w.toLowerCase()));
}

export function makeTitle(prompt: string): string {
  const words = keywords(prompt);
  if (words.length === 0) return "GAMEVERSE";
  return words
    .slice(0, 3)
    .map((w) => (/^[a-zA-Z]/.test(w) ? w.charAt(0).toUpperCase() + w.slice(1) : w))
    .join(" ");
}

export function generateImage(prompt: string, opts: { style?: string; ratio?: string }): ImageConfig {
  const seed = seedFrom(prompt + (opts.style ?? "") + (opts.ratio ?? ""));
  const r = rng(seed);
  const lower = prompt.toLowerCase();
  let style: ImageConfig["style"] = "wallpaper";
  if (opts.style && opts.style !== "auto") style = opts.style as ImageConfig["style"];
  else if (has(lower, ["شعار", "logo", "لوجو"])) style = "logo";
  else if (has(lower, ["غلاف", "cover", "ألبوم", "album"])) style = "cover";
  else if (has(lower, ["مصغر", "thumbnail", "يوتيوب", "youtube"])) style = "thumbnail";
  else if (has(lower, ["شخصية", "character", "بطل"])) style = "character";

  let scene: ImageConfig["scene"] = "abstract";
  if (has(lower, ["مدينة", "city", "شوارع", "حضري", "سايبر", "طوكيو"])) scene = "city";
  else if (has(lower, ["جبل", "mountain", "غابة", "طبيعة", "قلعة"])) scene = "mountains";
  else if (has(lower, ["فضاء", "space", "نجوم", "كوكب", "مجرة"])) scene = "space";
  else if (has(lower, ["صحراء", "desert", "رمل"])) scene = "desert";
  else if (has(lower, ["بحر", "ocean", "ماء", "موجة"])) scene = "ocean";
  else if (style === "wallpaper") scene = pick(r, ["city", "mountains", "space", "abstract"] as const);

  const ratio = (opts.ratio as ImageConfig["ratio"]) || (style === "thumbnail" ? "16:9" : style === "wallpaper" ? "9:16" : "1:1");

  return {
    kind: "image",
    seed,
    title: makeTitle(prompt),
    style,
    palette: detectPalette(prompt, r),
    ratio,
    scene,
    grain: between(r, 0.02, 0.08),
    rays: r() > 0.35,
    grid: scene === "city" || r() > 0.6,
    orbs: intBetween(r, 14, 60),
    typography: style === "logo" ? "neon" : style === "cover" ? "bold" : r() > 0.5 ? "outline" : "bold",
  };
}

/* ------------------------------ music generator ----------------------------- */

export type Note = { t: number; d: number; m: number; v: number };
export type Drum = { t: number; type: "kick" | "snare" | "hat" | "clap" | "tom" };
export type Section = { name: string; bars: number; melody: Note[]; bass: Note[]; drums: Drum[] };
export type MusicConfig = {
  kind: "music";
  seed: number;
  title: string;
  style: string;
  dialect: string;
  bpm: number;
  root: number;
  scaleName: string;
  scale: number[];
  durationSec: number;
  lyrics: { section: string; lines: string[] }[];
  sections: Section[];
  instruments: { lead: OscillatorType; bass: OscillatorType; pad: OscillatorType };
};

const SCALES: Record<string, number[]> = {
  حجاز: [0, 1, 4, 5, 7, 8, 11],
  نهاوند: [0, 2, 3, 5, 7, 8, 10],
  كرد: [0, 1, 3, 5, 7, 8, 10],
  راست: [0, 2, 4, 5, 7, 9, 10],
  "صغير طبيعي": [0, 2, 3, 5, 7, 8, 10],
  "كبير": [0, 2, 4, 5, 7, 9, 11],
  "خماسي صغير": [0, 3, 5, 7, 10],
};

const STYLES: { keys: string[]; name: string; bpm: [number, number]; scale: string[]; lead: OscillatorType; bass: OscillatorType; pad: OscillatorType }[] = [
  { keys: ["راب", "trap", "هيب هوب", "rap", "hiphop"], name: "تراب/راب", bpm: [128, 148], scale: ["حجاز", "خماسي صغير"], lead: "square", bass: "sine", pad: "triangle" },
  { keys: ["خليجي", "khaleeji", "سعودي", "إماراتي", "دحة"], name: "خليجي", bpm: [96, 120], scale: ["حجاز", "كرد"], lead: "triangle", bass: "sine", pad: "sine" },
  { keys: ["مصري", "مهرجانات", "شعبي", "masry"], name: "مهرجانات/شعبي", bpm: [118, 140], scale: ["صغير طبيعي", "حجاز"], lead: "sawtooth", bass: "square", pad: "triangle" },
  { keys: ["تركي", "turkish", "turkce", "أناضول"], name: "تركي/أناضولي", bpm: [92, 124], scale: ["حجاز", "نهاوند", "راست"], lead: "sawtooth", bass: "triangle", pad: "sine" },
  { keys: ["روك", "rock", "ميتال", "metal", "حماسي", "epic"], name: "روك/ملحمي", bpm: [120, 160], scale: ["خماسي صغير", "صغير طبيعي"], lead: "sawtooth", bass: "sawtooth", pad: "square" },
  { keys: ["lofi", "لوفي", "هادئ", "chill", "دراسة"], name: "Lo-Fi هادئ", bpm: [70, 88], scale: ["نهاوند", "كبير"], lead: "sine", bass: "sine", pad: "triangle" },
  { keys: ["بوب", "pop", "رقص", "dance", "edm", "إلكتروني"], name: "بوب/إلكتروني", bpm: [112, 128], scale: ["صغير طبيعي", "كبير"], lead: "square", bass: "sine", pad: "sawtooth" },
  { keys: ["إعلان", "ad", "تجاري", "قصير", "jingle"], name: "إعلاني", bpm: [100, 124], scale: ["كبير", "نهاوند"], lead: "triangle", bass: "sine", pad: "sine" },
];

const LYRIC_BANKS: Record<string, { nouns: string[]; verbs: string[]; adj: string[]; places: string[] }> = {
  فصحى: {
    nouns: ["القلب", "الحلم", "الليل", "النور", "الطريق", "الصوت", "الأمل", "الزمان", "البحر", "السماء"],
    verbs: ["يمضي", "يغنّي", "ينهض", "يلمع", "يعود", "يسافر", "يحكي", "يشتعل", "يبقى", "ينتصر"],
    adj: ["البعيد", "الأخير", "الجميل", "العنيد", "الذهبي", "الصامت", "الكبير", "الجديد"],
    places: ["في مدى الأفق", "بين النجوم", "فوق السحاب", "عند الشفق", "في عمق الروح", "خلف الجبال"],
  },
  مصرية: {
    nouns: ["القلب", "الليل", "الشارع", "الحلم", "الصوت", "الليلادي", "الحنين", "الناس"],
    verbs: ["بيجري", "بيغني", "بيقول", "بيرقص", "بيحلم", "بيعدي", "بيصحى", "بينادي"],
    adj: ["الحلو", "التقيل", "البعيد", "الجميل", "الجديد", "الغالي"],
    places: ["في وسط البلد", "على النيل", "تحت النور", "في آخر الليل", "جنب الحبايب"],
  },
  خليجية: {
    nouns: ["القلب", "الليل", "الدرّب", "الشوق", "الصوت", "الغلا", "الوعد", "الموج"],
    verbs: ["يمشي", "ينادي", "يسهر", "يغني", "يرجع", "يدور", "يحلى", "يطري"],
    adj: ["الغالي", "البعيد", "الحلو", "الوفي", "الكبير", "الزين"],
    places: ["على الساحل", "في وسط الدار", "فوق الرمال", "بين النخيل", "تحت القمر"],
  },
  شامية: {
    nouns: ["القلب", "الليل", "الحارة", "الشوق", "الصوت", "الياسمين", "الطرب"],
    verbs: ["بيمشي", "بيحكي", "بيغني", "بيسهر", "بيرجع", "بيضحك"],
    adj: ["الحلو", "الشامي", "القديم", "الغالي", "العتيق"],
    places: ["بدمشق القديمة", "فوق السطوح", "بين الياسمين", "على درب الحارة"],
  },
  تركية: {
    nouns: ["Kalbim", "Gece", "Yol", "Ateş", "Ses", "Rüya", "Deniz", "Şehir"],
    verbs: ["yanıyor", "çalıyor", "gidiyor", "bekliyor", "parlıyor", "dönüyor"],
    adj: ["uzak", "güzel", "son", "altın", "deli", "büyük"],
    places: ["Boğaz'da", "gece yarısı", "yıldızların altında", "Anadolu'da", "ışıklar içinde"],
  },
};

const DIALECT_BY_KEYS: [string[], string][] = [
  [["مصري", "مصر", "مهرجانات", "شعبي"], "مصرية"],
  [["خليجي", "سعودي", "إماراتي", "كويتي", "قطري"], "خليجية"],
  [["شامي", "سوري", "لبناني", "فلسطيني", "أردني"], "شامية"],
  [["تركي", "تركيا", "turkish", "turkce", "أناضول"], "تركية"],
  [["فصحى", "عربي فصحى", "كلاسيك"], "فصحى"],
];

export function detectDialect(prompt: string, r: () => number): string {
  const lower = prompt.toLowerCase();
  for (const [keys, name] of DIALECT_BY_KEYS) if (has(lower, keys)) return name;
  return pick(r, ["فصحى", "مصرية", "خليجية", "شامية"]);
}

function composeLine(bank: (typeof LYRIC_BANKS)["فصحى"], r: () => number, theme: string): string {
  const patterns = [
    () => `${pick(r, bank.nouns)} ${pick(r, bank.verbs)} ${pick(r, bank.places)}`,
    () => `يا ${pick(r, bank.nouns)} ${pick(r, bank.adj)}… ${theme}`,
    () => `${pick(r, bank.places)} ${pick(r, bank.nouns)} ${pick(r, bank.verbs)}`,
    () => `أنا ${pick(r, bank.nouns)} ${pick(r, bank.adj)} و${pick(r, bank.nouns)} ${pick(r, bank.verbs)}`,
    () => `${theme}… ${pick(r, bank.nouns)} ${pick(r, bank.verbs)} ${pick(r, bank.adj)}`,
  ];
  return pick(r, patterns)();
}

export function generateMusic(prompt: string, opts: { style?: string; dialect?: string; seconds?: number }): MusicConfig {
  const seed = seedFrom(prompt + (opts.style ?? "") + (opts.dialect ?? "") + (opts.seconds ?? 0));
  const r = rng(seed);
  const lower = prompt.toLowerCase();

  const styleDef =
    STYLES.find((s) => (opts.style && opts.style !== "auto" ? s.name === opts.style : has(lower, s.keys))) ??
    pick(r, STYLES);
  const dialect = opts.dialect && opts.dialect !== "auto" ? opts.dialect : detectDialect(prompt, r);
  const bank = LYRIC_BANKS[dialect] ?? LYRIC_BANKS["فصحى"];
  const bpm = intBetween(r, styleDef.bpm[0], styleDef.bpm[1]);
  const scaleName = pick(r, styleDef.scale);
  const scale = SCALES[scaleName] ?? SCALES["نهاوند"];
  const root = intBetween(r, 45, 55); // MIDI A2..G3
  const beat = 60 / bpm;
  const durationSec = Math.max(12, Math.min(90, opts.seconds ?? 32));

  const themeWords = keywords(prompt).slice(0, 2);
  const theme = themeWords.length ? themeWords.join(" ") : pick(r, bank.nouns);

  const lyrics: { section: string; lines: string[] }[] = [
    { section: "المقطع الأول", lines: Array.from({ length: 4 }, () => composeLine(bank, r, theme)) },
    { section: "اللازمة", lines: Array.from({ length: 4 }, () => composeLine(bank, r, theme)) },
    { section: "المقطع الثاني", lines: Array.from({ length: 4 }, () => composeLine(bank, r, theme)) },
    { section: "اللازمة", lines: Array.from({ length: 2 }, () => composeLine(bank, r, theme)) },
  ];
  if (dialect === "تركية") {
    lyrics.forEach((s) => (s.lines = s.lines.map((l) => l.replace(/[…،]/g, ","))));
  }

  const sections: Section[] = [];
  const chords = [0, 3, 4, 5, 2, 1];
  let t = 0;
  const structure: [string, number][] = [
    ["مقدمة", 2],
    ["مقطع", 4],
    ["لازمة", 4],
    ["مقطع", 4],
    ["لازمة", 4],
    ["ختام", 2],
  ];
  for (const [name, bars] of structure) {
    if (t * beat > durationSec) break;
    const melody: Note[] = [];
    const bass: Note[] = [];
    const drums: Drum[] = [];
    let degree = intBetween(r, 0, scale.length - 1);
    for (let b = 0; b < bars; b++) {
      const chordDeg = chords[(b + sections.length) % chords.length];
      const chordRoot = root + scale[chordDeg % scale.length];
      const steps = name === "مقدمة" || name === "ختام" ? 2 : intBetween(r, 3, 6);
      for (let s = 0; s < steps; s++) {
        const len = 4 / steps;
        if (r() > 0.12) {
          const jump = intBetween(r, -2, 2);
          degree = Math.max(0, Math.min(scale.length * 2 - 1, degree + jump));
          const octave = degree >= scale.length ? 12 : 0;
          const m = root + 12 + scale[degree % scale.length] + octave;
          melody.push({
            t: +(t + b * 4 + s * len).toFixed(3),
            d: +(len * 0.9).toFixed(3),
            m,
            v: +(name === "لازمة" ? between(r, 0.7, 0.95) : between(r, 0.5, 0.8)).toFixed(2),
          });
        }
      }
      bass.push({ t: t + b * 4, d: 2, m: chordRoot - 12, v: 0.85 });
      bass.push({ t: t + b * 4 + 2, d: 1.8, m: chordRoot - 12 + (r() > 0.6 ? scale[4 % scale.length] : 0), v: 0.7 });
      for (let s = 0; s < 8; s++) {
        const bt = t + b * 4 + s * 0.5;
        if (name === "مقدمة" && s % 4 !== 0) continue;
        if (s % 4 === 0) drums.push({ t: bt, type: "kick" });
        if (s % 4 === 2) drums.push({ t: bt, type: styleDef.name.includes("تراب") ? "clap" : "snare" });
        if (r() > 0.25) drums.push({ t: bt + 0.25, type: "hat" });
        if (styleDef.name.includes("تراب") && r() > 0.75) drums.push({ t: bt + 0.375, type: "hat" });
      }
    }
    sections.push({ name, bars, melody, bass, drums });
    t += bars * 4;
  }

  return {
    kind: "music",
    seed,
    title: makeTitle(prompt),
    style: styleDef.name,
    dialect,
    bpm,
    root,
    scaleName,
    scale,
    durationSec: +(t * beat).toFixed(1),
    lyrics,
    sections,
    instruments: { lead: styleDef.lead, bass: styleDef.bass, pad: styleDef.pad },
  };
}

/* ------------------------------ video generator ----------------------------- */

export type Scene = {
  index: number;
  duration: number;
  headline: string;
  subline: string;
  motion: "kenburns" | "pan-left" | "pan-right" | "zoom-in" | "zoom-out" | "tilt";
  transition: "fade" | "wipe" | "glitch" | "slide";
  image: string;
  palette: Palette;
  effects: { particles: boolean; scanlines: boolean; flash: boolean; grain: boolean };
};

export type VideoConfig = {
  kind: "video";
  seed: number;
  title: string;
  concept: string;
  style: "cinematic" | "ad" | "shorts" | "music" | "trailer";
  ratio: "16:9" | "9:16" | "1:1";
  quality: "720p" | "1080p" | "2K";
  fps: number;
  durationSec: number;
  scenes: Scene[];
  voiceover: string[];
  soundtrack: MusicConfig;
};

const VIDEO_STYLES: { keys: string[]; name: VideoConfig["style"]; ratio: VideoConfig["ratio"]; sec: number }[] = [
  { keys: ["shorts", "ريلز", "تيك توك", "قصير", "عمودي"], name: "shorts", ratio: "9:16", sec: 18 },
  { keys: ["إعلان", "ad", "تجاري", "منتج", "تسويق"], name: "ad", ratio: "16:9", sec: 24 },
  { keys: ["موسيقي", "music", "كليب", "أغنية"], name: "music", ratio: "16:9", sec: 26 },
  { keys: ["تريلر", "trailer", "إعلاني لعبة", "تشويقي"], name: "trailer", ratio: "16:9", sec: 22 },
  { keys: ["سينمائي", "cinematic", "فيلم"], name: "cinematic", ratio: "16:9", sec: 28 },
];

export function generateVideo(
  prompt: string,
  opts: { style?: string; ratio?: string; quality?: string; seconds?: number; images?: string[] },
): VideoConfig {
  const seed = seedFrom(prompt + JSON.stringify(opts));
  const r = rng(seed);
  const lower = prompt.toLowerCase();
  const styleDef =
    VIDEO_STYLES.find((s) => (opts.style && opts.style !== "auto" ? s.name === opts.style : has(lower, s.keys))) ??
    VIDEO_STYLES[0];
  const ratio = (opts.ratio as VideoConfig["ratio"]) || styleDef.ratio;
  const quality = (opts.quality as VideoConfig["quality"]) || "1080p";
  const total = Math.max(8, Math.min(45, opts.seconds ?? styleDef.sec));
  const palette = detectPalette(prompt, r);

  const beats = [
    { headline: makeTitle(prompt), subline: "الفصل الأول — البداية", motion: "zoom-in" },
    { headline: "العالم", subline: "استكشف كل زاوية", motion: "pan-right" },
    { headline: "التحدي", subline: "لا مجال للتراجع", motion: "kenburns" },
    { headline: "اللحظة", subline: "كل شيء يتغيّر الآن", motion: "tilt" },
    { headline: "الذروة", subline: "المواجهة الأخيرة", motion: "zoom-out" },
    { headline: makeTitle(prompt), subline: "قريبًا على GameVerse", motion: "kenburns" },
  ];
  const sceneCount = Math.max(3, Math.min(6, Math.round(total / 4.5)));
  const chosen = opts.images?.length ? opts.images : [];
  const scenes: Scene[] = [];
  const per = total / sceneCount;
  for (let i = 0; i < sceneCount; i++) {
    const b = beats[i % beats.length];
    scenes.push({
      index: i,
      duration: +per.toFixed(2),
      headline: i === sceneCount - 1 ? makeTitle(prompt) : b.headline,
      subline: i === sceneCount - 1 ? "حمّله الآن من GameVerse AI" : b.subline,
      motion: b.motion as Scene["motion"],
      transition: pick(r, ["fade", "wipe", "glitch", "slide"] as const),
      image: chosen[i % chosen.length] ?? "",
      palette: i % 2 === 0 ? palette : { ...palette, accent: palette.accent2, accent2: palette.accent },
      effects: {
        particles: r() > 0.3,
        scanlines: r() > 0.55,
        flash: i === sceneCount - 1 || r() > 0.8,
        grain: r() > 0.4,
      },
    });
  }

  const voiceover = scenes.map(
    (s, i) =>
      i === 0
        ? `${s.headline}… قصة تبدأ من هنا.`
        : i === scenes.length - 1
          ? `${s.headline} — متوفر الآن على GameVerse AI.`
          : s.subline,
  );

  return {
    kind: "video",
    seed,
    title: makeTitle(prompt),
    concept: prompt.trim(),
    style: styleDef.name,
    ratio,
    quality,
    fps: quality === "720p" ? 30 : 30,
    durationSec: +total.toFixed(1),
    scenes,
    voiceover,
    soundtrack: generateMusic(prompt + " instrumental", { style: "auto", seconds: Math.round(total) }),
  };
}

/* ------------------------------- game generator ------------------------------ */

export type GameDesign = {
  title: string;
  genre: string;
  engine: "Canvas 2D — GameVerse Runtime";
  world: { name: string; biome: string; description: string };
  characters: { name: string; role: string; ability: string; color: string }[];
  levels: { id: number; name: string; objective: string; difficulty: number; enemies: number }[];
  mechanics: string[];
  palette: Palette;
  seed: number;
  difficulty: "سهل" | "متوسط" | "صعب" | "خبير";
};

export type GameGenResult = {
  kind: "game";
  design: GameDesign;
  code: string;
  config: {
    genre: string;
    difficulty: string;
    levels: number;
    palette: Palette;
    seed: number;
    playerColor: string;
    enemyColor: string;
    speed: number;
    gravity: number;
    fireRate: number;
    enemyRate: number;
    title: string;
    lang: "ar";
  };
};

const GENRES: { keys: string[]; id: "shooter" | "racer" | "platformer" | "explorer"; name: string }[] = [
  { keys: ["فضاء", "space", "طائرة", "إطلاق", "shooter", "تصويب", "رماية", "سفينة"], id: "shooter", name: "تصويب فضائي" },
  { keys: ["سباق", "سيارة", "سيارات", "racing", "car", "drift", "درِفت", "طريق"], id: "racer", name: "سباق سيارات" },
  { keys: ["منصات", "قفز", "platform", "jump", "مغامرة", "بطل"], id: "platformer", name: "منصات وقفز" },
  { keys: ["عالم مفتوح", "open world", "استكشاف", "explore", "جمع", "صحراء", "غابة"], id: "explorer", name: "استكشاف عالم مفتوح" },
];

export function generateGame(prompt: string, opts: { genre?: string; levels?: number; difficulty?: string }): GameGenResult {
  const seed = seedFrom(prompt + JSON.stringify(opts));
  const r = rng(seed);
  const lower = prompt.toLowerCase();
  const genreDef =
    GENRES.find((g) => (opts.genre && opts.genre !== "auto" ? g.id === opts.genre : has(lower, g.keys))) ?? GENRES[0];
  const palette = detectPalette(prompt, r);
  const difficulty = (opts.difficulty as GameDesign["difficulty"]) || (pick(r, ["سهل", "متوسط", "صعب", "خبير"] as const) as GameDesign["difficulty"]);
  const levelCount = Math.max(3, Math.min(12, opts.levels ?? intBetween(r, 4, 8)));
  const diffMul = { سهل: 0.75, متوسط: 1, صعب: 1.3, خبير: 1.6 }[difficulty];

  const worldNames = ["نيونيا", "زاراك", "الرمال السبع", "أوريون", "مدينة الضباب", "وادي الشرر", "كوكب هيليوس", "القلعة المعلّقة"];
  const biomes = ["مدينة نيون ليلية", "صحراء ذهبية", "فضاء خارجي", "غابة مضيئة", "جبال ثلجية", "محيط رقمي"];
  const heroNames = ["سيف", "نور", "زين", "ليان", "كريم", "ريم", "فارس"];
  const abilities = ["اندفاع سريع", "درع طاقة", "رصاص مزدوج", "قفزة مضاعفة", "إبطاء الزمن", "شفافية مؤقتة"];

  const levelNamesPool = shuffle(
    r,
    ["البوابة", "المطاردة", "الحصار", "الانهيار", "القلب", "النهاية", "العبور", "الكمين", "البرج", "العاصفة", "الظلال", "الفجر", "المعبر", "الشرارة"],
  );

  const design: GameDesign = {
    title: makeTitle(prompt),
    genre: genreDef.name,
    engine: "Canvas 2D — GameVerse Runtime",
    world: {
      name: pick(r, worldNames),
      biome: pick(r, biomes),
      description: `عالم ${pick(r, biomes)} مولّد من وصفك: «${prompt.slice(0, 90)}». يضم ${levelCount} مرحلة متدرجة الصعوبة وأعداء بسلوكيات مختلفة.`,
    },
    characters: [
      { name: pick(r, heroNames), role: "البطل القابل للتحكم", ability: pick(r, abilities), color: palette.accent },
      { name: `${pick(r, ["حارس", "ظل", "صائد", "مارد"])} ${pick(r, worldNames)}`, role: "عدو رئيسي", ability: "هجوم موجي + استدعاء أعوان", color: palette.accent2 },
      { name: pick(r, ["المرشد", "الحدّاد", "الطيار", "الحكيم"]), role: "شخصية مساندة", ability: "ترقيات بين المراحل", color: palette.glow },
    ],
    levels: Array.from({ length: levelCount }, (_, i) => ({
      id: i + 1,
      name: `المرحلة ${i + 1}: ${levelNamesPool[i % levelNamesPool.length]}`,
      objective: pick(r, ["اجمع 12 شظية طاقة", "اصمد 60 ثانية", "دمّر 20 عدوًا", "اعبر الخريطة دون إصابة", "اهزم الزعيم"]),
      difficulty: +(1 + i * 0.35 * diffMul).toFixed(2),
      enemies: Math.round((4 + i * 2) * diffMul),
    })),
    mechanics: [
      "تحكم باللمس (سحب/أزرار) ولوحة المفاتيح معًا",
      "نظام نقاط وحياة مع حفظ أفضل نتيجة",
      "ترقيات تُفتح بعد كل مرحلة",
      `صعوبة متصاعدة بمعامل ${diffMul}`,
      "مؤثرات جسيمات واهتزاز شاشة",
    ],
    palette,
    seed,
    difficulty,
  };

  const config = {
    genre: genreDef.id,
    difficulty,
    levels: levelCount,
    palette,
    seed,
    playerColor: palette.accent,
    enemyColor: palette.accent2,
    speed: +(2.6 * diffMul + 1).toFixed(2),
    gravity: 0.62,
    fireRate: Math.max(6, Math.round(16 / diffMul)),
    enemyRate: Math.max(18, Math.round(70 / diffMul)),
    title: design.title,
    lang: "ar" as const,
  };

  return { kind: "game", design, config, code: buildGameCode(config, design) };
}

export { buildGameCode };
import { buildGameCode } from "@/lib/game-code";
