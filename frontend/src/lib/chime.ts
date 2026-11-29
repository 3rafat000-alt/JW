"use client";

const KEY = "jw_sound";

export function soundEnabled(): boolean {
  try { return localStorage.getItem(KEY) !== "off"; } catch { return true; }
}
export function setSoundEnabled(on: boolean) {
  try { localStorage.setItem(KEY, on ? "on" : "off"); } catch { /* ignore */ }
}

let ctx: AudioContext | null = null;

/** نغمة قصيرة هادئة (نوتتان) عند وصول زائر أو رسالة والتبويب مفتوح؛ تُولَّد بـWebAudio فلا ملف صوت. */
export function chime() {
  if (!soundEnabled()) return;
  try {
    ctx ??= new AudioContext();
    if (ctx.state === "suspended") void ctx.resume();
    const t0 = ctx.currentTime;
    [[660, 0], [880, 0.14]].forEach(([freq, delay]) => {
      const o = ctx!.createOscillator();
      const g = ctx!.createGain();
      o.type = "sine"; o.frequency.value = freq;
      g.gain.setValueAtTime(0.0001, t0 + delay);
      g.gain.exponentialRampToValueAtTime(0.18, t0 + delay + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + delay + 0.28);
      o.connect(g).connect(ctx!.destination);
      o.start(t0 + delay); o.stop(t0 + delay + 0.3);
    });
  } catch { /* المتصفح قد يمنع الصوت قبل أول نقرة */ }
}
