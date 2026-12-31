"use client";

import { useEffect, useState } from "react";
import { useApp } from "@/lib/appctx";
import { api } from "@/lib/api";
import type { Bootstrap, Project, ProjectKind } from "@/lib/types";
import { Badge, CountUp, Empty, Icon, Reveal, SectionHead, Spinner } from "@/components/ui";
import { GameTile } from "@/components/Cards";
import { ProjectList } from "@/components/tools/shared";

type Provider = { name: string; envKey: string; active: boolean; use: string };

const TOOLS: {
  kind: ProjectKind;
  title: string;
  en: string;
  desc: string;
  icon: string;
  cost: number;
  accent: string;
  bullets: string[];
}[] = [
  {
    kind: "game",
    title: "AI Game Creator",
    en: "صانع الألعاب بالذكاء الاصطناعي",
    desc: "اكتب وصفًا للعبتك واحصل على مشروع كامل: كود HTML5 قابل للعب فورًا، شخصيات، عوالم، مراحل، وتصدير للمشروع.",
    icon: "gamepad",
    cost: 15,
    accent: "#22d3ee",
    bullets: ["تصميم الشخصيات والعوالم", "توليد المراحل والأهداف", "كود Canvas جاهز للتشغيل", "تصدير المشروع HTML + JSON"],
  },
  {
    kind: "video",
    title: "AI Video Generator",
    en: "مولّد الفيديو من النص والصور",
    desc: "يحوّل وصفك أو صورك إلى فيديو بمشاهد وانتقالات وحركة كاميرا وموسيقى، ويُصدَّر كملف WebM حقيقي.",
    icon: "video",
    cost: 12,
    accent: "#a855f7",
    bullets: ["سينمائي / إعلاني / Shorts", "اختيار الجودة والمدة والأبعاد", "حركة كاميرا وانتقالات", "تصدير ملف فيديو قابل للنشر"],
  },
  {
    kind: "music",
    title: "AI Music Generator",
    en: "مولّد الأغاني والألحان",
    desc: "يؤلّف كلمات أصلية ويلحّنها بمقامات وإيقاعات حقيقية، ويُصدَّر ملف WAV قابل للاستماع والتنزيل.",
    icon: "music",
    cost: 8,
    accent: "#e0339a",
    bullets: ["كلمات باللهجات العربية والتركية", "مقامات: حجاز، نهاوند، كرد، راست", "أنماط: خليجي، مهرجانات، تراب، روك، Lo-Fi", "تشغيل مباشر + تنزيل WAV + نص الكلمات"],
  },
  {
    kind: "image",
    title: "AI Image Generator",
    en: "مولّد الصور والتصاميم",
    desc: "صور فنية من النص: أغلفة ألبومات وألعاب، شعارات، صور مصغرة، خلفيات وشخصيات بدقة تصل إلى 2K — مع محرّر كامل لصورك وخلفياتك.",
    icon: "image",
    cost: 4,
    accent: "#b6ff3d",
    bullets: ["أغلفة وشعارات وصور مصغرة", "أنماط: نيون، خيال، صحراوي، تقني", "مقاسات 1:1 و16:9 و9:16 و4:5", "محرّر صور: فلاتر، توهّج، قصّ، نص مضيء"],
  },
];

export default function Studio({ data }: { data: Bootstrap }) {
  const { openTool, openGame, user, ai, refreshAi, toast } = useApp();
  const [providers, setProviders] = useState<Provider[] | null>(null);
  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api<{ providers: Provider[]; costs: Record<string, number> }>("/api/ai")
      .then((r) => setProviders(r.providers))
      .catch(() => setProviders(null));
    refreshAi();
  }, [refreshAi]);

  useEffect(() => {
    if (!user) {
      setProjects([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    api<{ items: Project[] }>("/api/projects")
      .then((r) => setProjects(r.items))
      .catch(() => setProjects([]))
      .finally(() => setLoading(false));
  }, [user]);

  const removeProject = async (id: number) => {
    try {
      await api(`/api/projects?id=${id}`, { method: "DELETE" });
      setProjects((p) => p.filter((x) => x.id !== id));
    } catch {
      /* تجاهل */
    }
  };

  const counts = projects.reduce<Record<string, number>>((acc, p) => {
    acc[p.kind] = (acc[p.kind] ?? 0) + 1;
    return acc;
  }, {});

  return (
    <div className="px-4 pt-1">
      {/* header */}
      <div className="relative overflow-hidden rounded-3xl border border-violet/25 bg-gradient-to-br from-[#170c2e] via-[#0b0916] to-[#061a24] p-5">
        <div className="grid-drift pointer-events-none absolute inset-0 opacity-20" style={{ backgroundImage: "linear-gradient(rgba(168,85,247,.6) 1px,transparent 1px),linear-gradient(90deg,rgba(34,211,238,.5) 1px,transparent 1px)", backgroundSize: "34px 34px" }} />
        <span className="spin-slow pointer-events-none absolute -left-16 -top-16 h-44 w-44 rounded-full border border-neon/25" />
        <span className="spin-slow pointer-events-none absolute -left-10 -top-10 h-32 w-32 rounded-full border border-violet/30" style={{ animationDirection: "reverse" }} />
        <Badge tone="neon" className="relative">AI STUDIO · محرك التوليد</Badge>
        <h1 className="relative mt-2.5 font-display text-[26px] font-black leading-tight tracking-tight title-glow">
          استوديو الذكاء<br />الاصطناعي
        </h1>
        <p className="relative mt-2 max-w-[42ch] text-[12.5px] leading-relaxed text-cream/70">
          أربع أدوات إنتاج متكاملة تعمل على خادم التطبيق وتُخرج ملفات حقيقية قابلة للتنزيل: لعبة، فيديو، أغنية، صورة.
        </p>

        <div className="relative mt-4 grid grid-cols-3 gap-2">
          <div className="rounded-xl border border-white/10 bg-black/45 px-3 py-2.5 text-center">
            <p className="font-mono text-[18px] font-black text-lime">{user ? <CountUp to={user.credits} /> : "—"}</p>
            <p className="text-[10px] text-muted">رصيد النقاط</p>
          </div>
          <div className="rounded-xl border border-white/10 bg-black/45 px-3 py-2.5 text-center">
            <p className="font-mono text-[18px] font-black text-neon">{user ? projects.length : "—"}</p>
            <p className="text-[10px] text-muted">مشروع محفوظ</p>
          </div>
          <div className="rounded-xl border border-white/10 bg-black/45 px-3 py-2.5 text-center">
            <p className={`font-mono text-[18px] font-black ${user?.plan === "premium" ? "text-gold" : "text-violet2"}`}>
              {user ? (user.plan === "premium" ? "PREM" : "FREE") : "—"}
            </p>
            <p className="text-[10px] text-muted">نوع الحساب</p>
          </div>
        </div>
      </div>

      {/* tools */}
      <div className="mt-6">
        <SectionHead title="الأدوات الأربع الرئيسية" subtitle="اضغط لفتح الأداة والبدء فورًا" icon="sparkles" />
        <div className="space-y-3">
          {TOOLS.map((t, i) => (
            <Reveal key={t.kind} delay={i * 70}>
              <div className="relative overflow-hidden rounded-2xl border border-white/10 bg-[#0c0a17] p-4">
                <span className="absolute -left-10 -top-14 h-36 w-36 rounded-full opacity-20 blur-2xl" style={{ background: t.accent }} />
                <div className="relative flex items-start gap-3">
                  <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl border border-white/12 bg-black/50" style={{ color: t.accent }}>
                    <Icon name={t.icon} className="h-6 w-6" strokeWidth={1.8} />
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="font-display text-[15.5px] font-black">{t.title}</h3>
                      <span className="rounded-full border border-white/10 bg-black/45 px-2 py-[3px] font-mono text-[10px] font-bold text-lime">
                        {ai.tools[t.kind] === false
                          ? "موقوفة"
                          : `${user?.plan === "premium" ? Math.ceil((ai.costs[t.kind] ?? t.cost) / 2) : (ai.costs[t.kind] ?? t.cost)} نقطة`}
                      </span>
                    </div>
                    <p className="font-mono text-[9.5px] tracking-[0.14em] text-muted">{t.en}</p>
                    <p className="mt-2 text-[12px] leading-relaxed text-cream/65">{t.desc}</p>
                    <ul className="mt-2.5 grid grid-cols-1 gap-1">
                      {t.bullets.map((b) => (
                        <li key={b} className="flex items-start gap-1.5 text-[11px] text-muted">
                          <Icon name="check" className="mt-[2px] h-3 w-3 shrink-0" strokeWidth={3} />
                          <span style={{ color: t.accent }}>{b}</span>
                        </li>
                      ))}
                    </ul>
                    <button
                      onClick={() => (ai.tools[t.kind] === false ? toast("هذه الأداة موقوفة حاليًا من الإدارة", "err") : openTool(t.kind))}
                      className="mt-3 w-full rounded-xl border py-2.5 text-[12.5px] font-extrabold transition active:scale-[0.98] disabled:opacity-45"
                      style={{ borderColor: `${t.accent}55`, background: `${t.accent}14`, color: t.accent }}
                    >
                      <span className="flex items-center justify-center gap-1.5">
                        {ai.tools[t.kind] === false ? (
                          <>
                            <Icon name="lock" className="h-3.5 w-3.5" /> موقوفة من الإدارة
                          </>
                        ) : (
                          <>
                            تشغيل الأداة <Icon name="chevron" className="h-3.5 w-3.5" />
                          </>
                        )}
                      </span>
                    </button>
                  </div>
                </div>
              </div>
            </Reveal>
          ))}
        </div>
      </div>

      {/* providers */}
      <div className="mt-7">
        <SectionHead title="مزوّدو الخدمة المتصلون" subtitle="حالة المفاتيح في بيئة التشغيل الحقيقية" icon="globe" />
        {!providers ? (
          <p className="flex items-center justify-center gap-2 py-6 text-[12px] text-muted">
            <Spinner className="h-4 w-4" /> جارٍ فحص المزوّدين…
          </p>
        ) : (
          <div className="space-y-2">
            {providers.map((p) => (
              <div key={p.name} className="panel flex items-center gap-3 rounded-xl px-3 py-2.5">
                <span className={`h-2.5 w-2.5 shrink-0 rounded-full ${p.active ? "bg-lime shadow-[0_0_10px_2px_rgba(182,255,61,.6)]" : "bg-white/20"}`} />
                <div className="min-w-0 flex-1">
                  <p className="text-[12.5px] font-bold">{p.name}</p>
                  <p className="line-clamp-1 text-[10.5px] text-muted">{p.use}</p>
                </div>
                <span className={`shrink-0 font-mono text-[9.5px] ${p.active ? "text-lime" : "text-muted"}`}>{p.active ? "ACTIVE" : "NO KEY"}</span>
              </div>
            ))}
          </div>
        )}
        <p className="mt-2 text-[10.5px] leading-relaxed text-muted">
          عند غياب مفاتيح المزوّدين الخارجيين يعمل محرك GameVerse المحلي بالكامل (توليد إجرائي حقيقي للكود والألحان والصور
          ولوحات المشاهد) — لذلك لا يوجد زر معطّل في الاستوديو.
        </p>
      </div>

      {/* my projects */}
      <div className="mt-7">
        <SectionHead title="مشاريعي المحفوظة" subtitle="كل ما ولّدته محفوظ في حسابك ويمكن استعادته" icon="folder" />
        {!user ? (
          <Empty icon="lock" title="سجّل الدخول لحفظ مشاريعك" hint="بعد الدخول ستُحفظ كل لعبة وفيديو وأغنية وصورة تولّدها في حسابك مع إمكانية استعادتها في أي وقت." />
        ) : loading ? (
          <p className="flex items-center justify-center gap-2 py-6 text-[12px] text-muted">
            <Spinner className="h-4 w-4" /> جارٍ التحميل…
          </p>
        ) : (
          <>
            <div className="mb-3 grid grid-cols-4 gap-2">
              {(["game", "video", "music", "image"] as ProjectKind[]).map((k) => (
                <button key={k} onClick={() => openTool(k)} className="panel rounded-xl px-2 py-2.5 text-center transition hover:border-neon/40">
                  <p className="font-mono text-[15px] font-bold text-neon">{counts[k] ?? 0}</p>
                  <p className="text-[9.5px] text-muted">{k === "game" ? "ألعاب" : k === "video" ? "فيديو" : k === "music" ? "أغانٍ" : "صور"}</p>
                </button>
              ))}
            </div>
            <ProjectList
              projects={projects}
              icon="folder"
              accent="#a855f7"
              emptyHint="لا مشاريع بعد — ابدأ بأداة الصور (4 نقاط فقط) لتجربة المحرك."
              onOpen={(p) => openTool(p.kind)}
              onDelete={removeProject}
            />
          </>
        )}
      </div>

      {/* ai apps */}
      <div className="mt-7">
        <SectionHead title="تطبيقات AI من المتجر" subtitle="أدوات مساندة قابلة للتثبيت" icon="sparkles" />
        <div className="rail -mx-4 px-4">
          {data.aiApps.map((a, i) => (
            <GameTile key={a.id} game={a} onOpen={openGame} index={i} />
          ))}
        </div>
      </div>
    </div>
  );
}
