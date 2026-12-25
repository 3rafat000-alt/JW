"use client";

import { useState } from "react";
import type { Stats } from "@/domain/admin/types";
import { num } from "@/domain/admin/labels";

type Day = Stats["by_day"][number];

/** أعمدة للجلسات + خطّان للمحادثات والتحويلات. الأقدم على اليمين (اتجاه القراءة). */
export function TrendChart({ days }: { days: Day[] }) {
  const [hover, setHover] = useState<number | null>(null);
  const W = 720, H = 220, P = { t: 12, b: 26, l: 8, r: 34 };
  const iw = W - P.l - P.r, ih = H - P.t - P.b;
  const max = Math.max(5, ...days.map((d) => d.sessions));
  const step = iw / days.length;
  const x = (i: number) => W - P.r - step * (i + 0.5);
  const y = (v: number) => P.t + ih - (v / max) * ih;
  const line = (k: "conversations" | "handoffs") => days.map((d, i) => `${i ? "L" : "M"}${x(i).toFixed(1)},${y(d[k]).toFixed(1)}`).join(" ");
  const ticks = [0, 0.5, 1].map((f) => Math.round(max * f));
  const labelEvery = Math.ceil(days.length / 6);
  const h = hover !== null ? days[hover] : null;

  return (
    <div className="relative">
      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="w-full"
        role="img"
        aria-label="مخطط الجلسات والمحادثات والتحويلات اليومية"
        onMouseLeave={() => setHover(null)}
      >
        {ticks.map((t) => (
          <g key={t}>
            <line x1={P.l} x2={W - P.r} y1={y(t)} y2={y(t)} stroke="var(--jw-line)" strokeDasharray={t ? "3 4" : undefined} />
            <text x={W - P.r + 6} y={y(t) + 4} fontSize="11" fill="var(--jw-ink-soft)">{t}</text>
          </g>
        ))}
        {days.map((d, i) => (
          <g key={d.date} onMouseEnter={() => setHover(i)} onTouchStart={() => setHover(i)}>
            <rect x={x(i) - step / 2} y={P.t} width={step} height={ih + P.b} fill="transparent" />
            <rect
              x={x(i) - Math.max(1, step * 0.32)}
              y={y(d.sessions)}
              width={Math.max(2, step * 0.64)}
              height={P.t + ih - y(d.sessions)}
              rx="2"
              fill={hover === i ? "var(--jw-sand-deep)" : "var(--jw-sand)"}
            />
            {i % labelEvery === 0 && (
              <text x={x(i)} y={H - 7} fontSize="11" textAnchor="middle" fill="var(--jw-ink-soft)">
                {d.date.slice(5).replace("-", "/")}
              </text>
            )}
          </g>
        ))}
        <path d={line("conversations")} fill="none" stroke="var(--jw-olive)" strokeWidth="2.2" strokeLinejoin="round" strokeLinecap="round" />
        <path d={line("handoffs")} fill="none" stroke="var(--jw-bronze)" strokeWidth="2.2" strokeLinejoin="round" strokeLinecap="round" />
      </svg>
      {h && (
        <div className="pointer-events-none absolute start-2 top-0 rounded-xl border border-line bg-paper px-3 py-2 text-[13px] shadow-md">
          <p className="font-semibold">{h.date}</p>
          <p>الجلسات: <b className="tabular-nums">{num(h.sessions)}</b> · المحادثات: <b className="tabular-nums">{num(h.conversations)}</b></p>
          <p>النقرات: <b className="tabular-nums">{num(h.clicks)}</b> · التحويلات: <b className="tabular-nums">{num(h.handoffs)}</b></p>
        </div>
      )}
      <table className="sr-only">
        <caption>الحركة اليومية</caption>
        <thead>
          <tr><th>اليوم</th><th>جلسات</th><th>محادثات</th><th>نقرات</th><th>تحويلات</th></tr>
        </thead>
        <tbody>
          {days.map((d) => (
            <tr key={d.date}><td>{d.date}</td><td>{d.sessions}</td><td>{d.conversations}</td><td>{d.clicks}</td><td>{d.handoffs}</td></tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
