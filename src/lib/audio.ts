import type { MusicConfig, Note, Drum } from "@/lib/ai";

export const midiToFreq = (m: number) => 440 * Math.pow(2, (m - 69) / 12);

function noiseBuffer(ctx: BaseAudioContext) {
  const buf = ctx.createBuffer(1, ctx.sampleRate * 1, ctx.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  return buf;
}

type Ctx = AudioContext | OfflineAudioContext;

function voice(
  ctx: Ctx,
  dest: AudioNode,
  freq: number,
  start: number,
  dur: number,
  vel: number,
  type: OscillatorType,
  opts: { lowpass?: number; detune?: number; glide?: number } = {},
) {
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, start);
  if (opts.glide) osc.frequency.exponentialRampToValueAtTime(Math.max(30, opts.glide), start + dur);
  if (opts.detune) {
    const osc2 = ctx.createOscillator();
    osc2.type = type;
    osc2.frequency.setValueAtTime(freq, start);
    osc2.detune.setValueAtTime(opts.detune, start);
    const g2 = ctx.createGain();
    g2.gain.setValueAtTime(vel * 0.35, start);
    osc2.connect(g2).connect(gain);
    osc2.start(start);
    osc2.stop(start + dur + 0.08);
  }
  const a = 0.012;
  gain.gain.setValueAtTime(0.0001, start);
  gain.gain.exponentialRampToValueAtTime(Math.max(0.002, vel), start + a);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + dur);
  let node: AudioNode = gain;
  if (opts.lowpass) {
    const f = ctx.createBiquadFilter();
    f.type = "lowpass";
    f.frequency.setValueAtTime(opts.lowpass, start);
    gain.connect(f);
    node = f;
  }
  osc.connect(gain);
  node.connect(dest);
  osc.start(start);
  osc.stop(start + dur + 0.1);
}

function drum(ctx: Ctx, dest: AudioNode, hit: Drum, start: number, noise: AudioBuffer, level = 1) {
  if (hit.type === "kick" || hit.type === "tom") {
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = "sine";
    const f0 = hit.type === "kick" ? 140 : 210;
    const f1 = hit.type === "kick" ? 45 : 90;
    osc.frequency.setValueAtTime(f0, start);
    osc.frequency.exponentialRampToValueAtTime(f1, start + 0.13);
    g.gain.setValueAtTime(0.9 * level, start);
    g.gain.exponentialRampToValueAtTime(0.001, start + 0.28);
    osc.connect(g).connect(dest);
    osc.start(start);
    osc.stop(start + 0.3);
    return;
  }
  const src = ctx.createBufferSource();
  src.buffer = noise;
  const g = ctx.createGain();
  const f = ctx.createBiquadFilter();
  if (hit.type === "hat") {
    f.type = "highpass";
    f.frequency.value = 7200;
    g.gain.setValueAtTime(0.28 * level, start);
    g.gain.exponentialRampToValueAtTime(0.001, start + 0.05);
    src.playbackRate.value = 1.6;
  } else if (hit.type === "snare") {
    f.type = "bandpass";
    f.frequency.value = 1900;
    f.Q.value = 0.8;
    g.gain.setValueAtTime(0.5 * level, start);
    g.gain.exponentialRampToValueAtTime(0.001, start + 0.18);
  } else {
    f.type = "bandpass";
    f.frequency.value = 1400;
    g.gain.setValueAtTime(0.4 * level, start);
    g.gain.setValueAtTime(0.001, start + 0.03);
    g.gain.exponentialRampToValueAtTime(0.34 * level, start + 0.045);
    g.gain.exponentialRampToValueAtTime(0.001, start + 0.16);
  }
  src.connect(f).connect(g).connect(dest);
  src.start(start);
  src.stop(start + 0.25);
}

function schedule(ctx: Ctx, dest: AudioNode, cfg: MusicConfig, t0: number, level = 1) {
  const beat = 60 / cfg.bpm;
  const noise = noiseBuffer(ctx);
  const at = (beats: number) => t0 + beats * beat;

  const master = ctx.createGain();
  master.gain.value = level;
  const comp = ctx.createDynamicsCompressor();
  comp.threshold.value = -14;
  comp.ratio.value = 4;
  master.connect(comp).connect(dest);

  const reverb = ctx.createConvolver();
  const len = ctx.sampleRate * 1.6;
  const ir = ctx.createBuffer(2, len, ctx.sampleRate);
  for (let c = 0; c < 2; c++) {
    const d = ir.getChannelData(c);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.6);
  }
  reverb.buffer = ir;
  const wet = ctx.createGain();
  wet.gain.value = 0.22;
  reverb.connect(wet).connect(master);

  const allNotes: { n: Note; kind: "lead" | "bass" }[] = [];
  cfg.sections.forEach((s) => {
    s.melody.forEach((n) => allNotes.push({ n, kind: "lead" }));
    s.bass.forEach((n) => allNotes.push({ n, kind: "bass" }));
    // وسادة هارمونية فوق خط الباس
    s.bass.forEach((n) =>
      allNotes.push({ n: { ...n, m: n.m + 12, d: n.d * 1.8, v: n.v * 0.22 }, kind: "lead" }),
    );
    s.drums.forEach((d) => drum(ctx, master, d, at(d.t), noise, d.type === "hat" ? 0.75 : 1));
  });

  for (const { n, kind } of allNotes) {
    const isLead = kind === "lead";
    voice(
      ctx,
      isLead ? reverb : master,
      midiToFreq(n.m),
      at(n.t),
      n.d * beat,
      Math.min(0.5, n.v * (isLead ? 0.34 : 0.5)),
      isLead ? cfg.instruments.lead : cfg.instruments.bass,
      { lowpass: isLead ? 5200 : 900, detune: isLead ? 7 : 0 },
    );
    if (isLead) voice(ctx, master, midiToFreq(n.m), at(n.t), n.d * beat, Math.min(0.4, n.v * 0.28), cfg.instruments.lead, { lowpass: 3600 });
  }
  return master;
}

export function musicDuration(cfg: MusicConfig) {
  let maxT = 0;
  cfg.sections.forEach((s) => {
    s.melody.forEach((n) => (maxT = Math.max(maxT, n.t + n.d)));
    s.bass.forEach((n) => (maxT = Math.max(maxT, n.t + n.d)));
    s.drums.forEach((d) => (maxT = Math.max(maxT, d.t + 0.4)));
  });
  return (maxT * 60) / cfg.bpm + 0.6;
}

export type Playback = { stop: () => void; analyser: AnalyserNode; duration: number; startedAt: number };

export function playMusic(cfg: MusicConfig, onEnd?: () => void): Playback {
  const Ctx2 = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
  const ctx = new Ctx2();
  const analyser = ctx.createAnalyser();
  analyser.fftSize = 512;
  analyser.connect(ctx.destination);
  const dur = musicDuration(cfg);
  const t0 = ctx.currentTime + 0.08;
  schedule(ctx, analyser, cfg, t0);
  const timer = window.setTimeout(() => onEnd?.(), dur * 1000 + 200);
  return {
    analyser,
    duration: dur,
    startedAt: t0,
    stop() {
      window.clearTimeout(timer);
      ctx.close().catch(() => {});
    },
  };
}

export async function renderMusicWav(cfg: MusicConfig): Promise<Blob> {
  const dur = musicDuration(cfg);
  const sr = 44100;
  const ctx = new OfflineAudioContext(2, Math.ceil((dur + 0.8) * sr), sr);
  schedule(ctx, ctx.destination, cfg, 0.05);
  const buf = await ctx.startRendering();
  return encodeWav(buf);
}

export function encodeWav(buffer: AudioBuffer): Blob {
  const numCh = Math.min(2, buffer.numberOfChannels);
  const len = buffer.length;
  const data = new DataView(new ArrayBuffer(44 + len * numCh * 2));
  const writeStr = (off: number, s: string) => {
    for (let i = 0; i < s.length; i++) data.setUint8(off + i, s.charCodeAt(i));
  };
  writeStr(0, "RIFF");
  data.setUint32(4, 36 + len * numCh * 2, true);
  writeStr(8, "WAVE");
  writeStr(12, "fmt ");
  data.setUint32(16, 16, true);
  data.setUint16(20, 1, true);
  data.setUint16(22, numCh, true);
  data.setUint32(24, buffer.sampleRate, true);
  data.setUint32(28, buffer.sampleRate * numCh * 2, true);
  data.setUint16(32, numCh * 2, true);
  data.setUint16(34, 16, true);
  writeStr(36, "data");
  data.setUint32(40, len * numCh * 2, true);
  const chans: Float32Array[] = [];
  for (let c = 0; c < numCh; c++) chans.push(buffer.getChannelData(c));
  let off = 44;
  for (let i = 0; i < len; i++) {
    for (let c = 0; c < numCh; c++) {
      const v = Math.max(-1, Math.min(1, chans[c][i]));
      data.setInt16(off, v < 0 ? v * 0x8000 : v * 0x7fff, true);
      off += 2;
    }
  }
  return new Blob([data.buffer], { type: "audio/wav" });
}
