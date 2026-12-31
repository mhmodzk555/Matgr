import { sql } from "drizzle-orm";
import { db } from "@/db";
import { announcements, games, ratings, users } from "@/db/schema";
import { eq } from "drizzle-orm";
import { hashPassword } from "@/lib/auth";

const img = (id: number, w = 1000, h = 700) =>
  `https://images.pexels.com/photos/${id}/pexels-photo-${id}.jpeg?auto=compress&cs=tinysrgb&fit=crop&w=${w}&h=${h}`;

const galleryFor = (ids: number[]) => ids.map((i) => img(i, 900, 560));

type Seed = {
  slug: string;
  title: string;
  titleEn: string;
  platform: "pc" | "mobile" | "mix" | "ai";
  category: string;
  developer: string;
  description: string;
  cover: number;
  gallery: number[];
  sizeMb: number;
  version: string;
  android?: string;
  year: number;
  req: Record<string, string>;
  avg: number;
  votes: number;
  downloads: number;
  store: string;
  apk?: string;
  tags: string[];
  featured?: boolean;
  isNew?: boolean;
  offer?: number;
  mode?: string;
  graphics?: string;
};

const steam = (q: string) => `https://store.steampowered.com/search/?term=${encodeURIComponent(q)}`;
const play = (q: string) => `https://play.google.com/store/search?q=${encodeURIComponent(q)}&c=apps`;

const PC_REQ_HIGH = {
  "نظام التشغيل": "Windows 10/11 64-bit",
  المعالج: "Intel Core i7-10700K / Ryzen 7 5800X",
  "الذاكرة العشوائية": "16 GB RAM",
  "كرت الشاشة": "NVIDIA RTX 3070 8GB / RX 6800",
  التخزين: "SSD بمساحة متاحة 90 GB",
  DirectX: "الإصدار 12",
};
const PC_REQ_MID = {
  "نظام التشغيل": "Windows 10 64-bit",
  المعالج: "Intel Core i5-9400F / Ryzen 5 3600",
  "الذاكرة العشوائية": "8 GB RAM",
  "كرت الشاشة": "GTX 1660 Super 6GB",
  التخزين: "50 GB",
  DirectX: "الإصدار 12",
};
const MOB_REQ = (ram: string, android: string) => ({
  "نظام التشغيل": `Android ${android} أو أحدث`,
  المعالج: "Snapdragon 720G / Helio G95 أو أفضل",
  "الذاكرة العشوائية": ram,
  التخزين: "مساحة فارغة بحجم اللعبة + 1 GB",
  الاتصال: "إنترنت مستقر للأطوار الجماعية",
});

const SEEDS: Seed[] = [
  // ==================== PC ====================
  {
    slug: "shadow-legacy-last-siege",
    title: "أسطورة الظلال: الحصار الأخير",
    titleEn: "Shadow Legacy: Last Siege",
    platform: "pc",
    category: "أكشن و RPG",
    developer: "Obsidian Forge",
    description:
      "لعبة تقمص أدوار عالم مظلم بأسلوب سينمائي، تقود فيها آخر فرسان المملكة المحاصرة عبر 40 ساعة من القتال التكتيكي والاستكشاف. كل قرار يغيّر مصير المدن والشخصيات، مع نظام صنع أسلحة عميق ومعارك زعماء ملحمية.",
    cover: 9968434,
    gallery: [29223328, 37945451, 1119972],
    sizeMb: 82000,
    version: "2.4.1",
    year: 2025,
    req: PC_REQ_HIGH,
    avg: 4.8,
    votes: 12840,
    downloads: 486200,
    store: steam("dark fantasy action rpg"),
    tags: ["عالم مظلم", "قصة قوية", "منظور ثالث", "أونلاين تعاوني"],
    featured: true,
    graphics: "3D Ultra",
    mode: "أونلاين + أوفلاين",
  },
  {
    slug: "neon-drift-tokyo-2099",
    title: "نيون درِفت: طوكيو 2099",
    titleEn: "Neon Drift: Tokyo 2099",
    platform: "pc",
    category: "سباقات ومحاكاة",
    developer: "Velocity Works",
    description:
      "سباقات شوارع مستقبلية في طوكيو المضاءة بالنيون، مع فيزياء انزلاق واقعية وتخصيص كامل للمحركات والهياكل. أكثر من 60 سيارة مرخّصة و18 حلبة ليلية وأطوار مطاردة جماعية حتى 16 لاعبًا.",
    cover: 25637489,
    gallery: [9545744, 8960863, 4512439],
    sizeMb: 64000,
    version: "1.9.0",
    year: 2025,
    req: PC_REQ_HIGH,
    avg: 4.6,
    votes: 8420,
    downloads: 312800,
    store: steam("neon racing drift"),
    tags: ["سباقات", "نيون", "تخصيص سيارات", "16 لاعب"],
    featured: true,
    offer: 35,
    graphics: "3D",
    mode: "أونلاين",
  },
  {
    slug: "omega-protocol",
    title: "بروتوكول أوميغا",
    titleEn: "Omega Protocol",
    platform: "pc",
    category: "تصويب FPS",
    developer: "Iron Sight Studios",
    description:
      "تصويب تكتيكي من منظور الشخص الأول داخل مجمّع أبحاث سري خرج عن السيطرة. أطوار قصة مكثفة، اشتباكات 5 ضد 5 تنافسية، ونظام تعديل أسلحة يضم أكثر من 200 قطعة.",
    cover: 8108407,
    gallery: [7773719, 41464886, 17195067],
    sizeMb: 71000,
    version: "3.0.2",
    year: 2024,
    req: PC_REQ_HIGH,
    avg: 4.5,
    votes: 19310,
    downloads: 904500,
    store: steam("tactical fps shooter"),
    tags: ["FPS", "تنافسي", "تكتيكي", "خوادم رسمية"],
    graphics: "3D",
    mode: "أونلاين",
  },
  {
    slug: "sky-kingdom-last-dragon",
    title: "مملكة السماء: التنين الأخير",
    titleEn: "Sky Kingdom: The Last Dragon",
    platform: "pc",
    category: "عالم مفتوح",
    developer: "Aether Games",
    description:
      "عالم مفتوح شاسع فوق الغيوم حيث تطير على ظهر تنينك الأخير لاستكشاف ممالك عائمة وقرى منسية. نظام طقس ديناميكي، طيران حر، ومهمات قصصية مع 120 ساعة محتوى.",
    cover: 1119972,
    gallery: [9968434, 23853933, 32318831],
    sizeMb: 95000,
    version: "1.3.7",
    year: 2025,
    req: PC_REQ_HIGH,
    avg: 4.9,
    votes: 25640,
    downloads: 1240000,
    store: steam("open world dragon adventure"),
    tags: ["عالم مفتوح", "طيران", "مغامرة", "قصة"],
    featured: true,
    isNew: true,
    graphics: "3D Ultra",
    mode: "أوفلاين",
  },
  {
    slug: "cyber-hunter-2",
    title: "سايبر هنتر 2",
    titleEn: "Cyber Hunter II",
    platform: "pc",
    category: "عالم مفتوح",
    developer: "Nightline Interactive",
    description:
      "مدينة سايبربانك حيّة تتغير مع كل مهمة. اخترق الأنظمة، جنّد شخصيات، ونفّذ عمليات سرقة بأساليب متعددة: التخفي أو الاقتحام المباشر أو الحرب الرقمية.",
    cover: 41464886,
    gallery: [41838152, 35161171, 8108407],
    sizeMb: 88000,
    version: "2.1.0",
    year: 2024,
    req: PC_REQ_HIGH,
    avg: 4.4,
    votes: 7410,
    downloads: 268400,
    store: steam("cyberpunk open world"),
    tags: ["سايبربانك", "تخفي", "اختراق", "عالم مفتوح"],
    offer: 20,
    graphics: "3D",
    mode: "أونلاين + أوفلاين",
  },
  {
    slug: "champions-circuit-sim",
    title: "حلبة الأبطال: محاكي القيادة",
    titleEn: "Champions Circuit Simulator",
    platform: "pc",
    category: "سباقات ومحاكاة",
    developer: "Apex Simulation",
    description:
      "محاكاة قيادة احترافية بفيزياء إطارات حقيقية ودعم كامل لعجلات القيادة، مع 24 حلبة عالمية مرخّصة وبطولات موسم كامل وفرق هندسية لإدارة الإعدادات.",
    cover: 4512439,
    gallery: [4940928, 25637489, 9545744],
    sizeMb: 52000,
    version: "4.2.0",
    year: 2025,
    req: PC_REQ_MID,
    avg: 4.7,
    votes: 5120,
    downloads: 142300,
    store: steam("racing simulator wheel"),
    tags: ["محاكاة", "عجلات قيادة", "بطولات", "واقعي"],
    isNew: true,
    graphics: "3D",
    mode: "أونلاين + أوفلاين",
  },
  {
    slug: "castle-of-destiny",
    title: "قلعة القدر",
    titleEn: "Castle of Destiny",
    platform: "pc",
    category: "استراتيجية",
    developer: "Grand Strategy Lab",
    description:
      "استراتيجية في الوقت الحقيقي لبناء مملكتك من قرية صغيرة إلى إمبراطورية. إدارة موارد، تحالفات، وحصارات ضخمة حتى 8 لاعبين على خرائط مولّدة عشوائيًا.",
    cover: 37945451,
    gallery: [10475931, 9968434, 3933898],
    sizeMb: 24000,
    version: "1.6.3",
    year: 2023,
    req: PC_REQ_MID,
    avg: 4.3,
    votes: 3980,
    downloads: 98700,
    store: steam("real time strategy castle"),
    tags: ["RTS", "بناء ممالك", "حصار", "8 لاعبين"],
    graphics: "3D",
    mode: "أونلاين + أوفلاين",
  },

  // ==================== MOBILE ====================
  {
    slug: "kings-war-online",
    title: "حرب الملوك أونلاين",
    titleEn: "Kings War Online",
    platform: "mobile",
    category: "أكشن وحرب",
    developer: "Titan Mobile",
    description:
      "معارك جماعية 50 ضد 50 على خرائط ضخمة بأسلحة ومركبات حقيقية. نظام قبائل، حصارات أسبوعية، ومواسم تنافسية بجوائز. تعمل بسلاسة على الأجهزة المتوسطة.",
    cover: 39815703,
    gallery: [7773719, 6498960, 29096083],
    sizeMb: 2400,
    version: "6.8.1",
    android: "7.0",
    year: 2025,
    req: MOB_REQ("4 GB", "7.0"),
    avg: 4.6,
    votes: 48210,
    downloads: 3200000,
    store: play("kings war online battle"),
    apk: "/uploads/apk/kings-war-online-6.8.1.txt",
    tags: ["حرب", "أونلاين", "50v50", "قبائل"],
    featured: true,
    graphics: "3D HD",
    mode: "أونلاين",
  },
  {
    slug: "street-race-night-racer",
    title: "سباق الشوارع: نايت ريسر",
    titleEn: "Street Race: Night Racer",
    platform: "mobile",
    category: "سيارات وسباقات",
    developer: "Turbo Pixels",
    description:
      "سباقات ليلية في شوارع المدينة مع تحكم باللمس أو بالميلان، وتخصيص كامل للسيارات من المحرك إلى الألوان والملصقات. أكثر من 45 سيارة و12 مسارًا وأطوار شرطة ومطاردة.",
    cover: 9545744,
    gallery: [8960863, 25637489, 4940928],
    sizeMb: 1800,
    version: "3.4.0",
    android: "8.0",
    year: 2025,
    req: MOB_REQ("3 GB", "8.0"),
    avg: 4.5,
    votes: 21400,
    downloads: 1540000,
    store: play("night street racing car"),
    tags: ["سباقات", "سيارات", "ليلي", "تخصيص"],
    offer: 25,
    graphics: "3D",
    mode: "أونلاين + أوفلاين",
  },
  {
    slug: "sand-open-world",
    title: "عالم الرمال المفتوح",
    titleEn: "Sand Open World",
    platform: "mobile",
    category: "عالم مفتوح",
    developer: "Dune Interactive",
    description:
      "استكشف صحراء لا نهائية، ابنِ مخيماتك، قُد مركباتك، وصادق قبائل البدو في عالم مفتوح بالكامل بدون تحميل خرائط. دورة ليل ونهار حقيقية وعواصف رملية ديناميكية.",
    cover: 14332269,
    gallery: [32318831, 23853933, 10475931],
    sizeMb: 3100,
    version: "2.0.5",
    android: "9.0",
    year: 2025,
    req: MOB_REQ("6 GB", "9.0"),
    avg: 4.7,
    votes: 15600,
    downloads: 890000,
    store: play("open world desert survival"),
    tags: ["عالم مفتوح", "بقاء", "بناء", "استكشاف"],
    isNew: true,
    featured: true,
    graphics: "3D HD",
    mode: "أوفلاين",
  },
  {
    slug: "commando-desert-mission",
    title: "كوماندوز: مهمة الصحراء",
    titleEn: "Commando: Desert Mission",
    platform: "mobile",
    category: "أكشن وحرب",
    developer: "Steel Bullet",
    description:
      "لعبة أكشن وتصويب بمنظور الشخص الثالث عبر 60 مهمة سرية خلف خطوط العدو. أسلحة واقعية، تخفي، قنص، وإنقاذ رهائن مع قصة كاملة بالعربية.",
    cover: 7773719,
    gallery: [6498960, 39815703, 8108407],
    sizeMb: 1450,
    version: "5.2.2",
    android: "6.0",
    year: 2024,
    req: MOB_REQ("3 GB", "6.0"),
    avg: 4.4,
    votes: 33800,
    downloads: 2600000,
    store: play("commando shooter offline"),
    tags: ["أكشن", "تصويب", "مهام", "عربي"],
    graphics: "3D",
    mode: "أوفلاين",
  },
  {
    slug: "drift-legends-3d",
    title: "درِفت ليجندز 3D",
    titleEn: "Drift Legends 3D",
    platform: "mobile",
    category: "سيارات وسباقات",
    developer: "Sideways Games",
    description:
      "أفضل تجربة انزلاق على الجوال بفيزياء مطوّرة خصيصًا لشاشات اللمس. تحديات يومية، لوحات صدارة عالمية، ووضع تصوير حر لالتقاط لقطات سينمائية لسيارتك.",
    cover: 8960863,
    gallery: [9545744, 4512439, 25637489],
    sizeMb: 1650,
    version: "4.1.0",
    android: "8.0",
    year: 2025,
    req: MOB_REQ("4 GB", "8.0"),
    avg: 4.6,
    votes: 12700,
    downloads: 720000,
    store: play("drift legends racing"),
    tags: ["درِفت", "ثلاثية الأبعاد", "صدارة عالمية"],
    graphics: "3D",
    mode: "أونلاين + أوفلاين",
  },
  {
    slug: "city-empire-strategy",
    title: "إمبراطورية المدن",
    titleEn: "City Empire",
    platform: "mobile",
    category: "استراتيجية",
    developer: "Metro Labs",
    description:
      "ابنِ مدينتك من الصفر: طرق، طاقة، اقتصاد، ومواصلات عامة، ثم وسّع إمبراطوريتك بعقود تجارية وتحالفات مع مدن لاعبين آخرين حول العالم.",
    cover: 33944957,
    gallery: [10475931, 32318831, 37945451],
    sizeMb: 980,
    version: "7.0.3",
    android: "6.0",
    year: 2024,
    req: MOB_REQ("2 GB", "6.0"),
    avg: 4.3,
    votes: 27500,
    downloads: 1980000,
    store: play("city building strategy"),
    tags: ["بناء مدن", "استراتيجية", "اقتصاد", "تحالفات"],
    graphics: "3D",
    mode: "أونلاين + أوفلاين",
  },
  {
    slug: "fly-sim-airplane",
    title: "محاكي الطائرة: فلاي سِم",
    titleEn: "FlySim Airplane",
    platform: "mobile",
    category: "محاكاة",
    developer: "SkyReal",
    description:
      "محاكاة طيران واقعية بمقصورة قيادة تفاعلية بالكامل، مع 22 طائرة و150 مطارًا حقيقيًا وأحوال جوية متغيرة. تدعم وضع الطيار الآلي والتواصل مع برج المراقبة.",
    cover: 4940928,
    gallery: [4512439, 14332269, 41464886],
    sizeMb: 2600,
    version: "3.7.1",
    android: "9.0",
    year: 2025,
    req: MOB_REQ("6 GB", "9.0"),
    avg: 4.8,
    votes: 9300,
    downloads: 410000,
    store: play("flight simulator airplane"),
    tags: ["محاكاة", "طيران", "واقعي", "مطارات حقيقية"],
    isNew: true,
    graphics: "3D HD",
    mode: "أوفلاين",
  },
  {
    slug: "zombie-block-offline",
    title: "زومبي بلوك أوفلاين",
    titleEn: "Zombie Block Offline",
    platform: "mobile",
    category: "أوفلاين",
    developer: "Pixel Forge",
    description:
      "دافع عن ملاذك الأخير ضد موجات لا نهائية من الزومبي بأسلوب بكسل محبّب. تعمل بدون إنترنت تمامًا، مع ترقيات دائمة وأسلحة قابلة للتصنيع و200 مرحلة.",
    cover: 29096083,
    gallery: [371924, 7773751, 6498960],
    sizeMb: 320,
    version: "1.8.9",
    android: "5.0",
    year: 2023,
    req: MOB_REQ("2 GB", "5.0"),
    avg: 4.2,
    votes: 41200,
    downloads: 3600000,
    store: play("zombie offline pixel defense"),
    tags: ["أوفلاين", "بكسل", "دفاع", "خفيف"],
    offer: 50,
    graphics: "2D Pixel",
    mode: "أوفلاين",
  },
  {
    slug: "ninja-slash-arena",
    title: "نينجا سلاش أرينا",
    titleEn: "Ninja Slash Arena",
    platform: "mobile",
    category: "أونلاين",
    developer: "Katana Studio",
    description:
      "معارك نينجا سريعة 3 ضد 3 بجولات لا تتجاوز 90 ثانية. شخصيات بقدرات فريدة، خرائط عمودية، ونظام مواسم مع تصنيف عالمي.",
    cover: 7773751,
    gallery: [7773720, 39815703, 17195067],
    sizeMb: 1150,
    version: "2.9.4",
    android: "7.0",
    year: 2025,
    req: MOB_REQ("3 GB", "7.0"),
    avg: 4.5,
    votes: 18900,
    downloads: 1120000,
    store: play("ninja arena online battle"),
    tags: ["أونلاين", "3v3", "نينجا", "تنافسي"],
    graphics: "3D",
    mode: "أونلاين",
  },
  {
    slug: "vr-strike-mobile",
    title: "في آر سترايك",
    titleEn: "VR Strike",
    platform: "mobile",
    category: "ثلاثية الأبعاد",
    developer: "Immersive One",
    description:
      "تجربة واقع افتراضي على الجوال مع دعم نظارات VR ومنظار الكرتون. مهمات تسلل قصيرة مكثفة وتحكم بحركة الرأس أو باللمس.",
    cover: 6498960,
    gallery: [7773735, 8108407, 41838152],
    sizeMb: 1900,
    version: "1.4.0",
    android: "8.0",
    year: 2024,
    req: MOB_REQ("4 GB", "8.0"),
    avg: 4.1,
    votes: 6400,
    downloads: 280000,
    store: play("vr strike mobile"),
    tags: ["واقع افتراضي", "VR", "ثلاثية الأبعاد"],
    graphics: "3D VR",
    mode: "أوفلاين",
  },
  {
    slug: "pocket-kart-racing",
    title: "بوكيت كارت ريسنغ",
    titleEn: "Pocket Kart Racing",
    platform: "mobile",
    category: "أركيد",
    developer: "Funloop",
    description:
      "سباقات كارت ملوّنة لكل العائلة مع شخصيات مرحة، عناصر قوة مضحكة، و28 مسارًا بأجواء مختلفة من الشاطئ إلى الفضاء.",
    cover: 371924,
    gallery: [29096083, 7773541, 9545744],
    sizeMb: 760,
    version: "5.5.2",
    android: "5.1",
    year: 2023,
    req: MOB_REQ("2 GB", "5.1"),
    avg: 4.4,
    votes: 52300,
    downloads: 4100000,
    store: play("kart racing arcade family"),
    tags: ["أركيد", "عائلي", "سباقات", "عناصر قوة"],
    graphics: "3D",
    mode: "أونلاين + أوفلاين",
  },

  // ==================== MIX ====================
  {
    slug: "montage-pro-editor",
    title: "مونتاج برو: محرر الفيديو",
    titleEn: "Montage Pro Video Editor",
    platform: "mix",
    category: "تصميم ومونتاج",
    developer: "FrameLine",
    description:
      "محرر فيديو احترافي على الجوال بمسارات متعددة، قص دقيق بالإطار، تثبيت اهتزاز، تصحيح ألوان LUT، ومكتبة مؤثرات وانتقالات جاهزة مع تصدير حتى 4K 60fps.",
    cover: 33888373,
    gallery: [41838152, 7773541, 35161171],
    sizeMb: 240,
    version: "9.2.0",
    android: "8.0",
    year: 2025,
    req: MOB_REQ("4 GB", "8.0"),
    avg: 4.7,
    votes: 63100,
    downloads: 5200000,
    store: play("video editor montage pro"),
    tags: ["مونتاج", "4K", "مؤثرات", "بدون علامة مائية"],
    featured: true,
    isNew: true,
    graphics: "تطبيق",
    mode: "أوفلاين",
  },
  {
    slug: "phone-cleaner-boost",
    title: "منظّف الهاتف ومعزّز الأداء",
    titleEn: "Phone Cleaner & Booster",
    platform: "mix",
    category: "أدوات الهاتف",
    developer: "SwiftTools",
    description:
      "تنظيف الملفات المكررة والذاكرة المؤقتة، تبريد المعالج، إدارة التطبيقات العاملة في الخلفية، وتوفير البطارية بجدولة ذكية — كل ذلك بواجهة عربية كاملة.",
    cover: 7773541,
    gallery: [33888373, 10475931, 7773720],
    sizeMb: 45,
    version: "4.6.1",
    android: "6.0",
    year: 2024,
    req: MOB_REQ("2 GB", "6.0"),
    avg: 4.3,
    votes: 88400,
    downloads: 7800000,
    store: play("phone cleaner booster"),
    tags: ["أدوات", "تنظيف", "بطارية", "عربي"],
    graphics: "تطبيق",
    mode: "أوفلاين",
  },
  {
    slug: "flash-browser-private",
    title: "متصفح فلاش الخاص",
    titleEn: "Flash Private Browser",
    platform: "mix",
    category: "إنترنت وشبكات",
    developer: "NetWave",
    description:
      "متصفح سريع بحجم صغير مع مانع إعلانات مدمج، تصفح خاص حقيقي لا يحفظ سجلات، تنزيل مقاطع الفيديو، ومزامنة علامات التبويب بين الأجهزة.",
    cover: 35161171,
    gallery: [41838152, 8108407, 17195067],
    sizeMb: 68,
    version: "12.0.4",
    android: "7.0",
    year: 2025,
    req: MOB_REQ("2 GB", "7.0"),
    avg: 4.5,
    votes: 41200,
    downloads: 3100000,
    store: play("private browser adblock"),
    tags: ["متصفح", "خصوصية", "مانع إعلانات", "تنزيل فيديو"],
    offer: 15,
    graphics: "تطبيق",
    mode: "أونلاين",
  },
  {
    slug: "media-player-4k-hdr",
    title: "مشغّل الوسائط 4K HDR",
    titleEn: "Media Player 4K HDR",
    platform: "mix",
    category: "مشغلات وسائط",
    developer: "VividPlay",
    description:
      "يشغّل كل الصيغ تقريبًا مع دعم HDR10 وDolby، ترجمة مدمجة قابلة للتخصيص، بث من الشبكة المحلية DLNA/SMB، وم equalizer صوتي احترافي.",
    cover: 41838152,
    gallery: [35161171, 33888373, 4940928],
    sizeMb: 92,
    version: "6.3.0",
    android: "6.0",
    year: 2024,
    req: MOB_REQ("3 GB", "6.0"),
    avg: 4.8,
    votes: 120300,
    downloads: 9400000,
    store: play("4k hdr media player"),
    tags: ["مشغل", "HDR", "ترجمة", "DLNA"],
    featured: true,
    graphics: "تطبيق",
    mode: "أوفلاين",
  },
  {
    slug: "lost-forest-adventure",
    title: "الغابة المفقودة",
    titleEn: "The Lost Forest",
    platform: "mix",
    category: "مغامرات",
    developer: "Wild Tales",
    description:
      "لعبة مغامرات سردية برسوم مرسومة يدويًا وألغاز بيئية هادئة. قصة مؤثرة عن فتاة تبحث عن أخيها في غابة أسطورية، بموسيقى تصويرية أصلية.",
    cover: 32318831,
    gallery: [14332269, 23853933, 29223328],
    sizeMb: 1100,
    version: "1.2.0",
    android: "7.0",
    year: 2025,
    req: MOB_REQ("3 GB", "7.0"),
    avg: 4.9,
    votes: 7600,
    downloads: 320000,
    store: play("lost forest adventure puzzle"),
    tags: ["مغامرة", "ألغاز", "قصة", "رسوم يدوية"],
    isNew: true,
    graphics: "2D HD",
    mode: "أوفلاين",
  },
  {
    slug: "safe-file-manager",
    title: "مدير الملفات الآمن",
    titleEn: "Safe File Manager",
    platform: "mix",
    category: "أدوات الهاتف",
    developer: "VaultKit",
    description:
      "إدارة ملفات متقدمة مع خزنة مشفّرة AES-256، نقل لاسلكي سريع بين الأجهزة، ضغط وفك ضغط ZIP/RAR، ونسخ احتياطي سحابي اختياري.",
    cover: 10475931,
    gallery: [33944957, 37945451, 33888373],
    sizeMb: 38,
    version: "3.9.2",
    android: "6.0",
    year: 2024,
    req: MOB_REQ("2 GB", "6.0"),
    avg: 4.4,
    votes: 29800,
    downloads: 2200000,
    store: play("file manager vault encrypted"),
    tags: ["ملفات", "تشفير", "خزنة", "نسخ احتياطي"],
    graphics: "تطبيق",
    mode: "أوفلاين",
  },

  {
    slug: "droid-emulator-desktop",
    title: "محاكي أندرويد للكمبيوتر",
    titleEn: "Droid Emulator Desktop",
    platform: "mix",
    category: "محاكيات",
    developer: "VboxLabs",
    description:
      "شغّل تطبيقات وألعاب أندرويد على جهاز الكمبيوتر بأداء عالٍ مع دعم لوحة المفاتيح والماوس وعصا التحكم، وتخصيص المعالج والذاكرة ودقة الشاشة، وتشغيل أكثر من نسخة في الوقت نفسه.",
    cover: 6498960,
    gallery: [33888373, 7773541, 41838152],
    sizeMb: 520,
    version: "8.1.2",
    android: "",
    year: 2025,
    req: {
      "نظام التشغيل": "Windows 10/11 64-bit",
      المعالج: "Intel Core i3 أو أفضل مع دعم VT-x",
      "الذاكرة العشوائية": "4 GB (8 GB موصى به)",
      التخزين: "10 GB",
      "كرت الشاشة": "دعم OpenGL 4.5",
    },
    avg: 4.5,
    votes: 17400,
    downloads: 1250000,
    store: play("android emulator for pc"),
    tags: ["محاكي", "كمبيوتر", "أداء عالي", "لوحة مفاتيح"],
    isNew: true,
    graphics: "محاكي",
    mode: "أوفلاين",
  },
  {
    slug: "devkit-developer-tools",
    title: "DevKit: أدوات المطورين",
    titleEn: "DevKit Developer Tools",
    platform: "mix",
    category: "أدوات المطورين",
    developer: "CodeNest",
    description:
      "حزمة أدوات للمطوّر على الجوال: طرفية SSH، محرر أكواد بدعم الصيغة اللونية، اختبار واجهات REST، مولّد مفاتيح SHA/JWT، معاينة JSON، ومراقبة أداء التطبيقات.",
    cover: 8108407,
    gallery: [17195067, 33888373, 41464886],
    sizeMb: 78,
    version: "2.4.0",
    android: "8.0",
    year: 2025,
    req: MOB_REQ("3 GB", "8.0"),
    avg: 4.6,
    votes: 8900,
    downloads: 390000,
    store: play("developer tools terminal ssh"),
    tags: ["مطوّرون", "SSH", "محرر أكواد", "REST"],
    graphics: "تطبيق",
    mode: "أوفلاين",
  },

  // ==================== AI ====================
  {
    slug: "arabic-ai-assistant",
    title: "المساعد العربي الذكي",
    titleEn: "Arabic AI Assistant",
    platform: "ai",
    category: "ذكاء اصطناعي",
    developer: "GameVerse AI",
    description:
      "مساعد لغوي يفهم اللهجات العربية ويكتب المقالات والملخصات والرسائل ويترجم ويجيب عن الأسئلة بمصادر. يعمل داخل استوديو الذكاء الاصطناعي في التطبيق.",
    cover: 29223328,
    gallery: [9968434, 3933898, 7773720],
    sizeMb: 120,
    version: "2.3.0",
    android: "8.0",
    year: 2025,
    req: MOB_REQ("3 GB", "8.0"),
    avg: 4.8,
    votes: 15400,
    downloads: 860000,
    store: play("arabic ai assistant chat"),
    tags: ["AI", "لغة عربية", "كتابة", "ترجمة"],
    featured: true,
    isNew: true,
    graphics: "AI",
    mode: "أونلاين",
  },
  {
    slug: "ai-art-image-studio",
    title: "استوديو الصور الفنية AI",
    titleEn: "AI Art Image Studio",
    platform: "ai",
    category: "ذكاء اصطناعي",
    developer: "GameVerse AI",
    description:
      "حوّل وصفك النصي إلى صور فنية: أغلفة ألبومات، ملصقات ألعاب، شعارات، وصور مصغرة لليوتيوب. محرر خلفيات وإضاءة وأنماط رسم متعددة بدقة تصل إلى 2K.",
    cover: 17195067,
    gallery: [7773751, 33888373, 8108407],
    sizeMb: 180,
    version: "4.0.1",
    android: "8.0",
    year: 2025,
    req: MOB_REQ("4 GB", "8.0"),
    avg: 4.9,
    votes: 22800,
    downloads: 1400000,
    store: play("ai image generator art"),
    tags: ["AI", "صور", "أغلفة", "شعارات"],
    featured: true,
    graphics: "AI",
    mode: "أونلاين",
  },
  {
    slug: "ai-audio-lab",
    title: "مختبر الصوت AI",
    titleEn: "AI Audio Lab",
    platform: "ai",
    category: "ذكاء اصطناعي",
    developer: "GameVerse AI",
    description:
      "تأليف أغانٍ أصلية من كلماتك، توليد ألحان بأنماط عربية وتركية وغربية، فصل الصوت عن الموسيقى، وتحويل النص إلى تعليق صوتي طبيعي.",
    cover: 7773720,
    gallery: [7773735, 6498960, 33888373],
    sizeMb: 210,
    version: "3.1.4",
    android: "9.0",
    year: 2025,
    req: MOB_REQ("4 GB", "9.0"),
    avg: 4.7,
    votes: 11200,
    downloads: 640000,
    store: play("ai music generator audio"),
    tags: ["AI", "موسيقى", "غناء", "تعليق صوتي"],
    isNew: true,
    graphics: "AI",
    mode: "أونلاين",
  },
  {
    slug: "ai-screenwriter",
    title: "كاتب السيناريو AI",
    titleEn: "AI Screenwriter",
    platform: "ai",
    category: "ذكاء اصطناعي",
    developer: "GameVerse AI",
    description:
      "يكتب قصص الألعاب والسيناريوهات الإعلانية وحوارات الشخصيات بتقسيم مشاهد احترافي، ويقترح أسماء وأوصاف وعوالم جاهزة للتصدير إلى صانع الألعاب.",
    cover: 7773735,
    gallery: [41464886, 9968434, 39815703],
    sizeMb: 95,
    version: "1.9.0",
    android: "8.0",
    year: 2024,
    req: MOB_REQ("3 GB", "8.0"),
    avg: 4.5,
    votes: 5300,
    downloads: 240000,
    store: play("ai story writer screenplay"),
    tags: ["AI", "قصص", "سيناريو", "حوارات"],
    graphics: "AI",
    mode: "أونلاين",
  },
  {
    slug: "ai-smart-video-editor",
    title: "محرر الفيديو الذكي",
    titleEn: "AI Smart Video Editor",
    platform: "ai",
    category: "ذكاء اصطناعي",
    developer: "GameVerse AI",
    description:
      "حوّل نصًا أو مجموعة صور إلى فيديو جاهز بمشاهد وانتقالات وموسيقى وترجمة تلقائية. مقاسات جاهزة لليوتيوب وShorts وTikTok والإنستغرام.",
    cover: 23853933,
    gallery: [41838152, 35161171, 32318831],
    sizeMb: 260,
    version: "2.7.3",
    android: "9.0",
    year: 2025,
    req: MOB_REQ("4 GB", "9.0"),
    avg: 4.6,
    votes: 9800,
    downloads: 520000,
    store: play("ai video generator editor"),
    tags: ["AI", "فيديو", "Shorts", "ترجمة تلقائية"],
    offer: 30,
    graphics: "AI",
    mode: "أونلاين",
  },
  {
    slug: "ai-live-translator",
    title: "المترجم الفوري AI",
    titleEn: "AI Live Translator",
    platform: "ai",
    category: "ذكاء اصطناعي",
    developer: "GameVerse AI",
    description:
      "ترجمة فورية بالصوت والكاميرا لأكثر من 90 لغة مع وضع المحادثة المباشر وترجمة النصوص داخل الصور، ويعمل أوفلاين للحزم المحمّلة.",
    cover: 3933898,
    gallery: [10475931, 33944957, 14332269],
    sizeMb: 140,
    version: "5.4.2",
    android: "7.0",
    year: 2024,
    req: MOB_REQ("3 GB", "7.0"),
    avg: 4.4,
    votes: 31700,
    downloads: 2050000,
    store: play("ai live translator camera"),
    tags: ["AI", "ترجمة", "صوت", "كاميرا"],
    graphics: "AI",
    mode: "أونلاين + أوفلاين",
  },
];

const NEWS = [
  {
    title: "تحديث 2.4 لأسطورة الظلال",
    body: "منطقة جديدة «برج الرماد» + إصلاح مشاكل الأداء على كروت RTX.",
    type: "update",
  },
  { title: "خصم 35% على نيون درِفت", body: "العرض ساري لمدة 72 ساعة فقط داخل متجر PC.", type: "offer" },
  {
    title: "أداة AI Music Generator تدعم اللهجة الخليجية",
    body: "أضفنا مقامات خليجية وإيقاعات جديدة مع تحسين جودة الغناء.",
    type: "news",
  },
  {
    title: "إضافة ملف APK موثوق لحرب الملوك",
    body: "النسخة 6.8.1 موقّعة ومفحوصة ضد البرمجيات الخبيثة.",
    type: "update",
  },
  { title: "رصيد مجاني 40 نقطة لكل حساب جديد", body: "جرّب أدوات الاستوديو الأربع فور تسجيلك.", type: "news" },
];


/* ------------------------- مجتمع المقيّمين (بذر) ------------------------- */

const COMMUNITY: { u: string; n: string; c: string }[] = [
  { u: "falcon_sa", n: "صقر الرياض", c: "#22d3ee" },
  { u: "layla.gamer", n: "ليلى جيمنج", c: "#e0339a" },
  { u: "omar_dev", n: "عمر المطوّر", c: "#b6ff3d" },
  { u: "nour_art", n: "نور للفن", c: "#a855f7" },
  { u: "khaled_tr", n: "خالد إسطنبول", c: "#f5b544" },
  { u: "sara_play", n: "سارة بلاي", c: "#38bdf8" },
  { u: "yousef_pro", n: "يوسف برو", c: "#ff7a45" },
  { u: "malak_ui", n: "ملاك للتصميم", c: "#3ddc97" },
];

const COMMUNITY_REVIEWS: { slug: string; u: string; v: number; t: string }[] = [
  { slug: "sky-kingdom-last-dragon", u: "falcon_sa", v: 5, t: "أفضل عالم مفتوح لعبته على الكمبيوتر. الطيران فوق الممالك العائمة تجربة لا تُنسى، والأداء ممتاز على RTX 3070." },
  { slug: "sky-kingdom-last-dragon", u: "layla.gamer", v: 5, t: "القصة مؤثرة والمهام الجانبية ليست حشوًا. أنصح بها بشدة لمحبي الاستكشاف." },
  { slug: "shadow-legacy-last-siege", u: "yousef_pro", v: 5, t: "نظام صنع الأسلحة عميق جدًا ومعارك الزعماء تحتاج تكتيك حقيقي، ليست مجرد ضغط أزرار." },
  { slug: "shadow-legacy-last-siege", u: "omar_dev", v: 4, t: "رسوميات خرافية، لكن يحتاج 16GB رام فعلًا. على 8GB يعاني في المناطق المزدحمة." },
  { slug: "neon-drift-tokyo-2099", u: "khaled_tr", v: 5, t: "فيزياء الانزلاق واقعية بشكل مفاجئ ودعم عجلة القيادة ممتاز. الحلبات الليلية جميلة." },
  { slug: "neon-drift-tokyo-2099", u: "sara_play", v: 4, t: "ممتعة جدًا مع الأصدقاء، لكن أتمنى لو كانت خيارات التخصيص أوسع." },
  { slug: "omega-protocol", u: "yousef_pro", v: 4, t: "الخوادم مستقرة والتنافس متوازن. تعديل الأسلحة أفضل ما في اللعبة." },
  { slug: "kings-war-online", u: "falcon_sa", v: 5, t: "تشتغل بسلاسة على جهازي المتوسط وهذا أهم شي. معارك 50 ضد 50 حماسية جدًا." },
  { slug: "kings-war-online", u: "sara_play", v: 4, t: "نظام القبائل يخليك تلعب يوميًا. الإعلانات قليلة مقارنة بألعاب ثانية." },
  { slug: "street-race-night-racer", u: "khaled_tr", v: 5, t: "التحكم باللمس مضبوط جدًا وما فيه تأخير. المسارات الليلية أجمل من ألعاب كمبيوتر." },
  { slug: "sand-open-world", u: "layla.gamer", v: 5, t: "عالم مفتوح بدون تحميل خرائط على الجوال؟! العواصف الرملية مذهلة." },
  { slug: "fly-sim-airplane", u: "omar_dev", v: 5, t: "مقصورة قيادة تفاعلية بالكامل ومطارات حقيقية. أفضل محاكاة طيران على أندرويد بدون منافس." },
  { slug: "commando-desert-mission", u: "yousef_pro", v: 4, t: "60 مهمة أوفلاين بالكامل، ممتازة للسفر. الترجمة العربية سليمة." },
  { slug: "zombie-block-offline", u: "sara_play", v: 4, t: "خفيفة وتشتغل بدون نت، مثالية للبطارية. البكسل آرت جميل." },
  { slug: "montage-pro-editor", u: "malak_ui", v: 5, t: "أقصّ وأنشر محتوى يوميًا به. تصدير 4K بدون علامة مائية وهذا نادر." },
  { slug: "montage-pro-editor", u: "nour_art", v: 5, t: "مكتبة الانتقالات احترافية وتثبيت الاهتزاز ينقذ لقطات الحركة." },
  { slug: "media-player-4k-hdr", u: "omar_dev", v: 5, t: "يشغّل كل الصيغ مع HDR والبث من الشبكة المحلية. الـ equalizer ممتاز." },
  { slug: "flash-browser-private", u: "malak_ui", v: 4, t: "سريع وخفيف ومانع الإعلانات فعّال. أتمنى إضافة مزامنة علامات التبويب فعليًا." },
  { slug: "phone-cleaner-boost", u: "sara_play", v: 4, t: "واجهة عربية كاملة وبدون إعلانات مزعجة. وفر لي 6GB من الملفات المكررة." },
  { slug: "arabic-ai-assistant", u: "nour_art", v: 5, t: "يفهم اللهجة الخليجية بشكل مدهش ويكتب ملخصات دقيقة. أستخدمه يوميًا للشغل." },
  { slug: "ai-art-image-studio", u: "malak_ui", v: 5, t: "صممت به أغلفة قناتي كلها. الأنماط النيون والخيالية الأجمل." },
  { slug: "ai-audio-lab", u: "khaled_tr", v: 5, t: "المقامات التركية مضبوطة والإيقاعات طبيعية.تصدير WAV بجودة ممتازة." },
  { slug: "lost-forest-adventure", u: "layla.gamer", v: 5, t: "قصة تلمس القلب وألغاز ذكية بدون إحباط. الموسيقى التصويرية رائعة." },
  { slug: "droid-emulator-desktop", u: "omar_dev", v: 4, t: "أداء عالٍ مع دعم عصا التحكم. يحتاج تفعيل VT-x من البيوس." },
];

async function seedCommunity() {
  const existing = await db.select().from(users);
  const idByHandle = new Map<string, number>();
  const knownNames = new Set(existing.map((u) => u.username));
  for (const u of existing) idByHandle.set(u.email.split("@")[0], u.id);

  for (const c of COMMUNITY) {
    if (knownNames.has(c.n)) continue;
    const [u] = await db
      .insert(users)
      .values({
        email: `${c.u}@community.gameverse.app`,
        username: c.n,
        passwordHash: hashPassword(`${c.u}-${Math.random().toString(36).slice(2)}`),
        role: "user",
        plan: Math.random() > 0.7 ? "premium" : "free",
        credits: 20 + Math.floor(Math.random() * 80),
        avatarColor: c.c,
        bio: "عضو في مجتمع GameVerse AI",
        createdAt: new Date(Date.now() - Math.random() * 120 * 864e5),
      })
      .returning();
    idByHandle.set(c.u, u.id);
    knownNames.add(c.n);
  }

  const allGames = await db.select().from(games);
  const bySlug = new Map(allGames.map((g) => [g.slug, g]));
  const existingRatings = await db.select().from(ratings);
  const done = new Set(existingRatings.map((r) => `${r.userId}:${r.gameId}`));

  for (const r of COMMUNITY_REVIEWS) {
    const game = bySlug.get(r.slug);
    const userId = idByHandle.get(r.u);
    if (!game || !userId || done.has(`${userId}:${game.id}`)) continue;
    await db.insert(ratings).values({ userId, gameId: game.id, value: r.v, comment: r.t }).onConflictDoNothing();
    await db
      .update(games)
      .set({ ratingSum: game.ratingSum + r.v, ratingCount: game.ratingCount + 1 })
      .where(eq(games.id, game.id));
    game.ratingSum += r.v;
    game.ratingCount += 1;
    done.add(`${userId}:${game.id}`);
  }
}

export async function ensureSeeded(): Promise<boolean> {
  const res = await db.execute(sql`select count(*)::int as c from games`);
  const count = Number((res as unknown as { rows: { c: number }[] }).rows?.[0]?.c ?? 0);
  if (count > 0) {
    // guard مستقل: يضمن وجود مراجعات المجتمع حتى لو وُجدت تقييمات من مستخدمين آخرين
    const rc = await db.execute(
      sql`select count(*)::int as c from ratings r inner join users u on u.id = r.user_id where u.email like '%@community.gameverse.app'`,
    );
    if (Number((rc as unknown as { rows: { c: number }[] }).rows?.[0]?.c ?? 0) === 0) {
      await seedCommunity();
      return true;
    }
    return false;
  }

  await db.insert(games).values(
    SEEDS.map((s) => ({
      slug: s.slug,
      title: s.title,
      titleEn: s.titleEn,
      platform: s.platform,
      category: s.category,
      developer: s.developer,
      description: s.description,
      coverUrl: img(s.cover),
      gallery: galleryFor(s.gallery),
      videoUrl: "",
      sizeMb: s.sizeMb,
      version: s.version,
      androidVersion: s.android ?? "",
      releaseYear: s.year,
      requirements: s.req,
      ratingSum: Math.round(s.avg * s.votes),
      ratingCount: s.votes,
      downloads: s.downloads,
      downloadUrl: s.store,
      apkUrl: s.apk ?? "",
      tags: s.tags,
      featured: s.featured ?? false,
      isNew: s.isNew ?? false,
      offer: s.offer ?? 0,
      onlineMode: s.mode ?? "",
      graphics: s.graphics ?? "",
      createdAt: new Date(Date.now() - Math.random() * 60 * 864e5),
    })),
  );

  await db.insert(announcements).values(
    NEWS.map((n) => ({ title: n.title, body: n.body, type: n.type })),
  );

  // مقاطع تشويقية حقيقية (MP4) لعدد من العناصر
  const TRAILERS: Record<string, string> = {
    "shadow-legacy-last-siege": "https://videos.pexels.com/video-files/35725496/15141754_1920_1080_30fps.mp4",
    "neon-drift-tokyo-2099": "https://videos.pexels.com/video-files/32357604/13805364_1920_1080_24fps.mp4",
    "omega-protocol": "https://videos.pexels.com/video-files/36063695/15294300_1920_1080_30fps.mp4",
    "sky-kingdom-last-dragon": "https://videos.pexels.com/video-files/11063871/11063871-hd_1920_1080_60fps.mp4",
    "kings-war-online": "https://videos.pexels.com/video-files/36116792/15316422_1920_1080_30fps.mp4",
    "street-race-night-racer": "https://videos.pexels.com/video-files/32357604/13805364_1920_1080_24fps.mp4",
    "montage-pro-editor": "https://videos.pexels.com/video-files/11063871/11063871-hd_1920_1080_60fps.mp4",
    "ai-art-image-studio": "https://videos.pexels.com/video-files/36063695/15294300_1920_1080_30fps.mp4",
  };
  for (const [slug, url] of Object.entries(TRAILERS)) {
    await db.update(games).set({ videoUrl: url }).where(sql`slug = ${slug}`);
  }

  const existing = await db.select().from(users).where(sql`email = 'admin@gameverse.app'`).limit(1);
  if (existing.length === 0) {
    await db.insert(users).values([
      {
        email: "admin@gameverse.app",
        username: "مدير GameVerse",
        passwordHash: hashPassword("Admin@12345"),
        role: "admin",
        plan: "premium",
        credits: 5000,
        avatarColor: "#22d3ee",
        bio: "حساب المدير — إدارة المحتوى والمستخدمين والاشتراكات.",
      },
      {
        email: "demo@gameverse.app",
        username: "لاعب تجريبي",
        passwordHash: hashPassword("Demo@12345"),
        role: "user",
        plan: "free",
        credits: 60,
        avatarColor: "#a855f7",
        bio: "حساب تجريبي لاستكشاف المتجر واستوديو الذكاء الاصطناعي.",
      },
    ]);
  }

  await seedCommunity();
  return true;
}
