"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowRightIcon, ChatBubbleLeftRightIcon, CheckIcon, DevicePhoneMobileIcon, GlobeAltIcon, HandRaisedIcon,
  MagnifyingGlassIcon, MapPinIcon, PaperAirplaneIcon, SparklesIcon,
} from "@heroicons/react/24/outline";
import type {
  AdsOverview, Channel, ConversationDetail, ConversationItem, ConvStatus, InboxCounts, LeadStage, Paginated, WhatsappStatus,
} from "@/domain/admin/types";
import { STAGE_LABEL, STATUS_LABEL, contactTitle, eventLocation, eventSummary, eventTitle, fmtAgo, fmtDate } from "@/domain/admin/labels";
import { get, patch, post } from "@/infrastructure/admin/AdminHttpClient";
import { useResource } from "@/application/admin/useResource";
import { useDateRange } from "@/presentation/admin/date-range";
import DatePresetBar from "@/presentation/admin/DatePresetBar";
import {
  Badge, Btn, Card, EmptyState, ErrorState, Field, LoadingBlock, PageHeader, StaleNotice, cx, inputCls, useToast,
} from "@/presentation/admin/primitives";
import { earthUrl } from "@/presentation/admin/LiveVisitors";

type Segment = "" | "new" | "potential" | "paid" | "buyer" | "old" | "vip" | "fake" | "unread" | "mine";
const SEGMENTS: { key: Segment; label: string }[] = [
  { key: "", label: "الكل" }, { key: "new", label: "جديدة" }, { key: "potential", label: "محتملة" }, { key: "paid", label: "دفعت" },
  { key: "buyer", label: "مشترية" }, { key: "vip", label: "مميّزة (متكررة)" }, { key: "old", label: "قديمة" }, { key: "fake", label: "غير جادة" },
  { key: "unread", label: "غير مقروءة" }, { key: "mine", label: "بيدكِ" },
];
const TAG: Record<string, { label: string; tone: "calm" | "bronze" | "danger" | "neutral" }> = {
  vip: { label: "غنية", tone: "bronze" }, fake: { label: "غير جادة", tone: "danger" }, follow: { label: "للمتابعة", tone: "calm" },
};
const CHANNELS: { key: Channel; label: string; Icon: typeof GlobeAltIcon }[] = [
  { key: "web", label: "الموقع", Icon: GlobeAltIcon }, { key: "whatsapp", label: "واتساب", Icon: DevicePhoneMobileIcon },
];
const OUTCOME: Record<string, string> = {
  processed: "وصلت وعولجت", owner_ignored: "من رقمكِ (متجاهَلة — ابدئي بكلمة «تجربة» لتجرّبي)", duplicate: "مكرّرة", owner_typed: "كتبتِها من هاتفكِ",
};
const INTAKE_LABEL: Record<string, string> = {
  name: "الاسم", age: "العمر", country: "الدولة", dialect: "اللهجة", relation: "الشخص المعني",
  person_name: "اسم الشخص المعني", person_age: "عمر الشخص المعني", topic: "الموضوع", topics: "مواضيع ذُكرت",
  started_at: "المشكلة منذ", goal: "ما تتمناه", completeness: "اكتمال الملف",
};

/** حالة الربط + آخر ما وصل من الجسر، ليُعرف فوراً هل المشكلة في الربط أم في الإرسال. */
function WhatsappNotice({ status, recent, history }: { status?: WhatsappStatus | null; recent: InboxCounts["recent_whatsapp"]; history?: InboxCounts["history_import"] }) {
  const connected = status?.state === "connected";
  return (
    <div className={cx("space-y-1 border-b border-line px-4 py-2.5 text-[13px]", connected ? "bg-calm-wash/60 text-calm-deep" : "bg-[#f7efe4] text-ink")}>
      {status && !connected && (
        <p>
          واتساب غير متصل. <a href="/admin/whatsapp" className="font-medium underline">اربطيه من هنا</a> لتصل الرسائل.
        </p>
      )}
      {connected && <p>متصل برقم <span dir="ltr">+{status?.phone}</span>. أي عميلة تراسل هذا الرقم تظهر هنا.</p>}
      {connected && !recent.length && (
        <p className="text-ink-soft">لم تصل أي رسالة بعد الربط. للتجربة راسلي هذا الرقم من رقم آخر، أو من رقمكِ مع بدء الرسالة بكلمة «تجربة».</p>
      )}
      {!!history && (
        <p className="text-ink-soft">استُوردت {history.chats} محادثة قديمة ({history.messages} رسالة) من تاريخ واتساب، وهي تظهر في «قديمة» ويتدرب منها المساعد.</p>
      )}
      {!!recent.length && (
        <p className="text-ink-soft">آخر وارد: {fmtAgo(recent[0].at)} — {OUTCOME[recent[0].outcome] ?? recent[0].outcome}</p>
      )}
    </div>
  );
}

const stageTone = (s: LeadStage) => (s === "booked" ? "success" : s === "qualified" || s === "handed_off" ? "warning" : "neutral") as "calm" | "bronze" | "neutral";

export default function ConversationsPage() {
  const [channel, setChannel] = useState<Channel>("web");
  const [status, setStatus] = useState<"" | ConvStatus>("");
  const [segment, setSegment] = useState<Segment>("");
  const [q, setQ] = useState("");
  const [dq, setDq] = useState("");
  const [selected, setSelected] = useState<number | null>(null);
  const [page, setPage] = useState(1);

  // بحث متأخر 350ms، وأي تغيير في الفلاتر يعيد إلى الصفحة الأولى.
  useEffect(() => {
    const t = setTimeout(() => {
      setDq(q);
      setPage(1);
    }, 350);
    return () => clearTimeout(t);
  }, [q]);

  const changeChannel = (next: Channel) => {
    setChannel(next);
    setSelected(null);
    setSegment("");
    setStatus("");
    setPage(1);
  };
  const changeSegment = (next: Segment) => {
    setSegment(next);
    setSelected(null);
    setPage(1);
  };

  const { range } = useDateRange();
  const qs = useMemo(() => {
    const p = new URLSearchParams();
    p.set("channel", channel);
    if (status) p.set("status", status);
    if (segment) p.set("segment", segment);
    if (dq) p.set("q", dq);
    // فلتر الفترة يُطبَّق على كل الشرائح (يدعم آخر ساعة وآخر 12 ساعة).
    p.set("from", range.fromAt ?? range.from);
    p.set("to", range.toAt ?? range.to);
    p.set("page", String(page));
    return p.toString();
  }, [channel, status, segment, dq, range.from, range.to, range.fromAt, range.toAt, page]);

  const counts = useResource(() => get<InboxCounts>("/admin/conversations/counts"), [], 15000);
  const seg = useResource(() => get<{ segments: Record<string, number> }>(`/admin/conversations/counts?channel=${channel}`), [channel], 15000);
  const wa = useResource(() => get<WhatsappStatus>("/admin/whatsapp/status"), [], 20000);
  const list = useResource(() => get<Paginated<ConversationItem>>(`/admin/conversations?${qs}`), [qs], 15000);

  const meta = list.data?.meta;
  const lastPage = meta?.last_page ?? 1;
  const currentPage = meta?.current_page ?? page;

  return (
    <>
      <PageHeader eyebrow="المحادثات · الموقع وواتساب" title="صندوق المحادثات" subtitle="تابعي كل ما يجري مع الزائرات، وتولّي أي محادثة متى شئتِ." />
      <DatePresetBar />
      <div className="grid gap-5 lg:h-[calc(100dvh-16.5rem)] lg:grid-cols-[22rem_1fr]">
        {/* القائمة */}
        <Card pad={false} className={cx("flex min-h-0 flex-col overflow-hidden", selected !== null && "hidden lg:flex")}>
          <div role="tablist" aria-label="قناة المحادثات" className="grid grid-cols-2 gap-1 border-b border-line bg-sand/50 p-1.5">
            {CHANNELS.map(({ key, label, Icon }) => {
              const c = counts.data?.[key];
              return (
                <button
                  key={key}
                  role="tab"
                  aria-selected={channel === key}
                  onClick={() => changeChannel(key)}
                  className={cx(
                    "flex min-h-11 items-center justify-center gap-2 rounded-lg text-[15px] font-medium transition-colors",
                    channel === key ? "bg-white text-ink shadow-sm ring-1 ring-line" : "text-ink-soft hover:bg-white/60",
                  )}
                >
                  <Icon className={cx("size-5", channel === key && "text-bronze")} />
                  {label}
                  <span className="text-xs text-ink-soft" dir="ltr">{c?.total ?? 0}</span>
                  {!!c?.unread && <span className="rounded-full bg-danger px-1.5 text-[11px] font-semibold text-white" dir="ltr">{c.unread}</span>}
                </button>
              );
            })}
          </div>
          {channel === "whatsapp" && <WhatsappNotice status={wa.data} recent={counts.data?.recent_whatsapp ?? []} history={counts.data?.history_import} />}
          <div role="group" aria-label="تصنيف العميلات" className="jw-scroll-x flex gap-1.5 overflow-x-auto border-b border-line px-3 py-2.5">
            {SEGMENTS.map(({ key, label }) => {
              const n = key === "" ? (counts.data?.[channel]?.total ?? 0) : (seg.data?.segments[key] ?? 0);
              const on = segment === key;
              return (
                <button
                  key={key || "all"}
                  onClick={() => changeSegment(key)}
                  aria-pressed={on}
                  className={cx(
                    "flex min-h-11 shrink-0 items-center gap-1.5 rounded-full border px-3 text-[14px] font-medium transition-colors",
                    on ? "border-[var(--adm-accent)] bg-[var(--adm-accent)] text-white" : "border-line bg-white text-ink-soft hover:bg-sand",
                  )}
                >
                  {label}
                  <span className={cx("text-xs", on ? "text-white/80" : "text-ink-soft")} dir="ltr">{n}</span>
                </button>
              );
            })}
          </div>
          <div className="space-y-2 border-b border-line p-3">
            <div className="relative">
              <MagnifyingGlassIcon className="pointer-events-none absolute start-3 top-1/2 size-5 -translate-y-1/2 text-ink-soft" />
              <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="بحث بالاسم أو الرقم أو المرجع" aria-label="بحث" className={inputCls + " !ps-10"} />
            </div>
            <div className="flex gap-2">
              <select aria-label="الحالة" value={status} onChange={(e) => { setStatus(e.target.value as "" | ConvStatus); setPage(1); }} className={inputCls + " !py-2"}>
                <option value="">كل الحالات</option>
                {(Object.keys(STATUS_LABEL) as ConvStatus[]).map((s) => (
                  <option key={s} value={s}>{STATUS_LABEL[s]}</option>
                ))}
              </select>
            </div>
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto">
            <StaleNotice message={list.staleError} />
            {list.loading && !list.data ? (
              <LoadingBlock />
            ) : list.error ? (
              <ErrorState message={list.error} onRetry={list.reload} />
            ) : !list.data?.data.length ? (
              <EmptyState
                title={channel === "whatsapp" ? "لا محادثات واتساب بعد" : "لا محادثات من الموقع بعد"}
                text={
                  (status || dq)
                    ? "جرّبي تغيير الفلاتر."
                    : channel === "whatsapp"
                      ? "ستظهر هنا محادثة كل عميلة تراسل رقم الجسر."
                      : "ستظهر هنا أول محادثة فور بدئها."
                }
              />
            ) : (
              <>
                <ul>
                  {list.data.data.map((c) => (
                    <li key={c.id}>
                      <button
                        onClick={() => setSelected(c.id)}
                        aria-current={selected === c.id}
                        className={cx(
                          "flex w-full gap-3 border-b border-line/70 border-s-[3px] px-4 py-3.5 text-start transition-colors hover:bg-sand/60",
                          selected === c.id ? "border-s-bronze bg-sand" : "border-s-transparent",
                        )}
                      >
                        <span className="mt-0.5 grid size-10 shrink-0 place-items-center rounded-full bg-sand-deep/70 text-bronze-deep">
                          {c.channel === "whatsapp" ? <DevicePhoneMobileIcon className="size-5" /> : <GlobeAltIcon className="size-5" />}
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="flex items-center justify-between gap-2">
                            <span className="truncate font-medium" dir="auto">{contactTitle(c)}</span>
                            <span className="shrink-0 text-xs text-ink-soft">{fmtAgo(c.last_message_at)}</span>
                          </span>
                          {c.channel === "whatsapp" && c.contact_phone && (
                            <span className="block text-[12px] text-ink-soft" dir={c.contact_is_lid ? "rtl" : "ltr"}>
                              {c.contact_is_lid ? "رقم مخفي من واتساب" : `+${c.contact_phone}`}
                            </span>
                          )}
                          <span className="block truncate text-[14px] text-ink-soft" dir="auto">{c.last_message_preview}</span>
                          <span className="mt-1.5 flex flex-wrap items-center gap-1.5">
                            <Badge tone={stageTone(c.lead_stage)}>{STAGE_LABEL[c.lead_stage]}</Badge>
                            {c.customer_class_label && (
                              <Badge tone={c.customer_class === "vip" ? "bronze" : c.customer_class === "first_buyer" ? "success" : "neutral"}>
                                {c.customer_class === "vip" ? "زبونة مميّزة" : c.customer_class_label}
                              </Badge>
                            )}
                            {c.tags.filter((t) => t !== "vip").map((t) => (
                              <Badge key={t} tone={TAG[t]?.tone ?? "neutral"}>{TAG[t]?.label ?? t}</Badge>
                            ))}
                            {c.paid_total > 0 && <Badge tone="success">دفعت {c.paid_total}{c.payments_count && c.payments_count > 1 ? ` · ${c.payments_count} مرات` : ""}</Badge>}
                            {c.human_controlled && <Badge tone="ink"><HandRaisedIcon className="size-3" />بيدكِ</Badge>}
                            {c.unread > 0 && <Badge tone="danger">{c.unread} جديدة</Badge>}
                          </span>
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
                {lastPage > 1 && (
                  <nav aria-label="صفحات المحادثات" className="flex items-center justify-between gap-2 border-t border-line px-3 py-2">
                    <Btn size="sm" variant="ghost" disabled={currentPage <= 1} onClick={() => setPage((p) => Math.max(1, p - 1))}>
                      ← الأحدث
                    </Btn>
                    <span className="text-[13px] text-ink-soft">
                      صفحة {currentPage} من {lastPage} · {meta?.total ?? 0} محادثة
                    </span>
                    <Btn size="sm" variant="ghost" disabled={currentPage >= lastPage} onClick={() => setPage((p) => p + 1)}>
                      الأقدم →
                    </Btn>
                  </nav>
                )}
              </>
            )}
          </div>
        </Card>

        {/* التفاصيل */}
        <div className={cx("min-h-0", selected === null && "hidden lg:block")}>
          {selected === null ? (
            <Card className="grid h-full min-h-72 place-items-center">
              <EmptyState title="اختاري محادثة" text="اضغطي على أي محادثة من القائمة لعرضها والرد عليها." />
            </Card>
          ) : (
            <ConversationView key={selected} id={selected} onBack={() => setSelected(null)} onChanged={list.refresh} />
          )}
        </div>
      </div>
    </>
  );
}

function ConversationView({ id, onBack, onChanged }: { id: number; onBack: () => void; onChanged: () => void }) {
  const toast = useToast();
  const { data: c, setData, error, staleError, loading, reload, refresh } = useResource(() => get<ConversationDetail>(`/admin/conversations/${id}`), [id], 8000);
  const [tab, setTab] = useState<"chat" | "info">("chat");
  const [text, setText] = useState("");
  const [busy, setBusy] = useState<string | null>(null);
  const end = useRef<HTMLDivElement>(null);
  const count = c?.messages.length ?? 0;

  useEffect(() => {
    end.current?.scrollIntoView({ block: "end" });
  }, [count, tab]);

  /** ينفّذ إجراءً ويعيد true عند النجاح فقط (كي نحفظ نص الرد عند الفشل). */
  async function act(key: string, fn: () => Promise<unknown>, ok?: string): Promise<boolean> {
    setBusy(key);
    try {
      await fn();
      await refresh();
      onChanged();
      if (ok) toast("ok", ok);
      return true;
    } catch (e) {
      toast("err", e instanceof Error ? e.message : "تعذّر تنفيذ الطلب");
      return false;
    } finally {
      setBusy(null);
    }
  }

  async function send(e: React.FormEvent) {
    e.preventDefault();
    const t = text.trim();
    if (!t) return;
    const ok = await act("send", () => post(`/admin/conversations/${id}/messages`, { content: t }));
    // لا يُمحى نص الرد إلا إذا نجح الإرسال (وإلا فقدنا ما كتبته المالكة).
    if (ok) setText("");
  }

  if (loading && !c) return <Card className="h-full"><LoadingBlock /></Card>;
  if (error || !c) return <Card><ErrorState message={error ?? "المحادثة غير موجودة"} onRetry={reload} /></Card>;

  return (
    <Card pad={false} className="flex h-[78dvh] min-h-0 flex-col overflow-hidden lg:h-full">
      <header className="flex items-center gap-3 border-b border-line px-4 py-3">
        <button type="button" onClick={onBack} aria-label="رجوع للقائمة" className="grid size-11 place-items-center rounded-lg hover:bg-sand lg:hidden">
          <ArrowRightIcon className="size-5" />
        </button>
        <div className="min-w-0 flex-1">
          <p className="truncate text-[15px] font-bold" dir="auto">{contactTitle(c)}</p>
          <p className="flex flex-wrap items-center gap-2 text-[12.5px] text-ink-soft">
            {c.channel === "whatsapp" ? "واتساب" : "الموقع"} · <span dir="ltr">{c.ref_code}</span> · {c.messages.length} رسالة
            {c.agent_stage_label ? <span> · {c.agent_stage_label}</span> : null}
            {c.human_controlled
              ? <Badge tone="ink"><HandRaisedIcon className="size-3" />بيدكِ</Badge>
              : <Badge tone="success"><SparklesIcon className="size-3" />بيد المساعد</Badge>}
          </p>
        </div>
        {c.human_controlled ? (
          <Btn size="sm" loading={busy === "release"} onClick={() => act("release", () => post(`/admin/conversations/${id}/release`), "أُعيدت المحادثة للمساعد")}>
            إعادة للمساعد
          </Btn>
        ) : (
          <Btn size="sm" variant="bronze" loading={busy === "takeover"} onClick={() => act("takeover", () => post(`/admin/conversations/${id}/takeover`), "المحادثة الآن بيدكِ")}>
            تولّي المحادثة
          </Btn>
        )}
      </header>

      <StaleNotice message={staleError} />

      <div className="flex flex-wrap items-center gap-2 border-b border-line px-4 py-2.5">
        {Object.entries(TAG).map(([k, v]) => {
          const on = (c.tags ?? []).includes(k);
          return (
            <button
              key={k}
              aria-pressed={on}
              disabled={busy === "tag"}
              onClick={() =>
                act(
                  "tag",
                  () => patch(`/admin/conversations/${id}`, { tags: on ? c.tags.filter((t) => t !== k) : [...(c.tags ?? []), k] }),
                  on ? "أُزيل الوسم" : `وُسمت «${v.label}»`,
                )
              }
              className={cx(
                "inline-flex min-h-11 items-center gap-1 rounded-full border px-3 text-[13px] font-medium transition-colors",
                on ? "border-bronze bg-[#efe3d3] text-bronze-deep" : "border-line bg-white text-ink-soft hover:bg-sand",
              )}
            >
              {on ? <CheckIcon className="size-3.5" aria-hidden="true" /> : <span aria-hidden="true">+</span>}
              {v.label}
            </button>
          );
        })}
        {c.contact_phone && c.channel === "whatsapp" && !c.contact_is_lid && (
          <a href={`https://wa.me/${c.contact_phone}`} target="_blank" rel="noreferrer" className="ms-auto inline-flex min-h-11 items-center rounded-full border border-line bg-white px-3 text-[13px] font-medium text-calm hover:bg-sand" dir="ltr">
            +{c.contact_phone}
          </a>
        )}
      </div>

      <div className="flex border-b border-line px-2" role="tablist">
        {([["chat", "المحادثة", ChatBubbleLeftRightIcon], ["info", "التفاصيل والإسناد", GlobeAltIcon]] as const).map(([k, l, I]) => (
          <button
            key={k}
            type="button"
            role="tab"
            aria-selected={tab === k}
            onClick={() => setTab(k)}
            className={cx("flex items-center gap-1.5 border-b-2 px-4 py-2.5 text-[15px] font-medium", tab === k ? "border-calm text-calm" : "border-transparent text-ink-soft")}
          >
            <I className="size-4" />
            {l}
          </button>
        ))}
      </div>

      {tab === "chat" ? (
        <>
          <div className="min-h-0 flex-1 space-y-3 overflow-y-auto bg-sand/30 px-4 py-4">
            {c.messages.length === 0 && <EmptyState title="لا رسائل بعد" />}
            {c.messages.map((m) => (
              <div key={m.id} className={cx("flex", m.role === "user" ? "justify-start" : "justify-end")}>
                <div
                  className={cx(
                    "max-w-[85%] rounded-2xl px-4 py-2.5 text-[15px] leading-7 sm:max-w-[70%]",
                    m.role === "user"
                      ? "rounded-ss-sm border border-line bg-white"
                      : m.role === "owner"
                        ? "rounded-se-sm bg-[var(--adm-accent)] text-white"
                        : "rounded-se-sm bg-sand-deep/70",
                  )}
                >
                  <p className="mb-0.5 text-[11px] font-medium opacity-75">
                    {m.role === "user" ? "الزائرة" : m.role === "owner" ? "أنتِ" : "المساعد"} · {fmtDate(m.created_at)}
                  </p>
                  <p className="whitespace-pre-wrap" dir="auto">{m.content}</p>
                </div>
              </div>
            ))}
            <div ref={end} />
          </div>
          <div className="border-t border-line p-3">
            {c.human_controlled ? (
              <form onSubmit={send} className="flex items-end gap-2">
                <textarea
                  value={text}
                  onChange={(e) => setText(e.target.value)}
                  rows={2}
                  placeholder="اكتبي ردّكِ… (يُرسل باسم الشيخة)"
                  aria-label="الرد"
                  className={inputCls + " resize-none"}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && !e.shiftKey) {
                      e.preventDefault();
                      e.currentTarget.form?.requestSubmit();
                    }
                  }}
                />
                <Btn type="submit" variant="primary" loading={busy === "send"} disabled={!text.trim()} className="!h-12 !px-4" aria-label="إرسال">
                  <PaperAirplaneIcon className="size-5 -scale-x-100" />
                </Btn>
              </form>
            ) : (
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-calm-wash px-4 py-3 text-[15px] text-calm-deep">
                <span className="flex items-center gap-2">
                  <SparklesIcon className="size-5" />
                  المساعد يتولّى الرد الآن. تولّي المحادثة لتكتبي بنفسكِ.
                </span>
                <Btn size="sm" variant="bronze" loading={busy === "takeover"} onClick={() => act("takeover", () => post(`/admin/conversations/${id}/takeover`), "المحادثة الآن بيدكِ")}>
                  تولّي
                </Btn>
              </div>
            )}
          </div>
        </>
      ) : (
        <InfoTab
          c={c}
          onSave={(b, ok) => act("save", () => patch(`/admin/conversations/${id}`, b), ok)}
          saving={busy === "save"}
          onBook={(v) => act("book", () => post("/admin/conversions", { conversation_id: id, type: "booked", value: v }), "سُجّل الحجز")}
          setData={setData}
        />
      )}
    </Card>
  );
}

function InfoTab({
  c, onSave, saving, onBook, setData,
}: {
  c: ConversationDetail;
  onSave: (b: Record<string, unknown>, ok: string) => void;
  saving: boolean;
  onBook: (v: number | undefined) => void;
  setData: (d: ConversationDetail) => void;
}) {
  const [name, setName] = useState(c.contact_name ?? "");
  const [notes, setNotes] = useState(c.notes ?? "");
  const [value, setValue] = useState("");
  const a = c.attribution;

  // متوسط تكلفة النقرة من تقرير وكيل الحملة (آخر 7 أيام) لعرضه بجانب تفاصيل النقرة.
  const ads = useResource(() => get<AdsOverview>("/admin/ads"), [], 300000);
  const summary = ads.data?.report?.summary as ({ currency?: string; current_7d?: { cpc?: number | null } } | null | undefined);
  const currency = summary?.currency ?? "USD";
  const avgCpc = summary?.current_7d?.cpc ?? null;
  const reportDate = ads.data?.report?.date ?? null;

  const rows: [string, string | null | undefined][] = [
    ["المصدر", a?.source],
    ["الوسيط", a?.medium],
    ["الحملة", a?.campaign],
    ["الكلمة", a?.term],
    ["المحتوى", a?.content],
    ["معرّف النقرة", a?.gclid],
    ["صفحة الدخول", a?.landing_url],
    ["المُحيل", a?.referrer],
    ["أول زيارة", c.created_at ? fmtDate(c.created_at) : "—"],
    ["آخر رسالة", c.last_message_at ? fmtDate(c.last_message_at) : "—"],
  ];

  const geoEvent = (c.events ?? []).map((e) => ({ e, loc: eventLocation(e) })).find((x) => x.loc);

  const prof = c.profile;

  return (
    <div className="min-h-0 flex-1 space-y-6 overflow-y-auto p-4">
      {prof && (
        <div className="border border-line bg-[var(--adm-surface)] p-4" aria-label="تحليل سلوك الزبونة">
          <div className="mb-2 flex flex-wrap items-center gap-2">
            <h3 className="font-semibold">تحليل السلوك والتصنيف</h3>
            <Badge tone={prof.class === "vip" ? "bronze" : prof.class === "first_buyer" ? "success" : "neutral"}>{prof.class === "vip" ? "زبونة مميّزة" : prof.class_label}</Badge>
            {prof.whatsapp_received && <Badge tone="success">وصلت رسالة واتساب</Badge>}
            {prof.geo && <Badge tone="neutral">شاركت موقعها</Badge>}
          </div>
          <p className="text-[13.5px] leading-7 text-ink-soft">{prof.summary}</p>
          <dl className="mt-3 grid gap-x-6 gap-y-1 text-[13px] sm:grid-cols-2 lg:grid-cols-4">
            <div className="flex justify-between gap-2 border-b border-line/60 py-1"><dt className="text-ink-soft">الدفعات</dt><dd className="font-semibold tabular-nums">{prof.payments_count}</dd></div>
            <div className="flex justify-between gap-2 border-b border-line/60 py-1"><dt className="text-ink-soft">إجمالي المدفوع</dt><dd className="font-semibold tabular-nums">{prof.paid_total}</dd></div>
            <div className="flex justify-between gap-2 border-b border-line/60 py-1"><dt className="text-ink-soft">رسائل الزبونة</dt><dd className="font-semibold tabular-nums">{prof.messages_count}</dd></div>
            <div className="flex justify-between gap-2 border-b border-line/60 py-1"><dt className="text-ink-soft">أحداث مسجّلة</dt><dd className="font-semibold tabular-nums">{prof.events_count}</dd></div>
            {prof.first_name && <div className="flex justify-between gap-2 border-b border-line/60 py-1"><dt className="text-ink-soft">الاسم الأول</dt><dd className="font-semibold">{prof.first_name}</dd></div>}
            {prof.nationality && <div className="flex justify-between gap-2 border-b border-line/60 py-1"><dt className="text-ink-soft">الجنسية</dt><dd className="font-semibold">{prof.nationality}</dd></div>}
            {prof.gender && <div className="flex justify-between gap-2 border-b border-line/60 py-1"><dt className="text-ink-soft">الجنس</dt><dd className="font-semibold">{prof.gender === "female" ? "أنثى" : "ذكر"}</dd></div>}
          </dl>
          {prof.interests.length > 0 && (
            <p className="mt-2.5 flex flex-wrap items-center gap-1.5 text-[13px]">
              <span className="text-ink-soft">الاهتمامات:</span>
              {prof.interests.map((t) => <Badge key={t} tone="bronze">{t}</Badge>)}
            </p>
          )}
          {prof.milestones.length > 0 && (
            <ol className="mt-3 space-y-1.5 border-s border-line ps-3 text-[12.5px] text-ink-soft">
              {prof.milestones.map((m) => (
                <li key={m.key}><span className="font-semibold text-ink">{m.label}</span> · {fmtDate(m.at)}</li>
              ))}
            </ol>
          )}
        </div>
      )}

      {(c.agent_stage_label || (c.intake && Object.keys(c.intake).length > 0)) && (
        <div className="border border-line bg-[var(--adm-surface)] p-4" aria-label="ملف الاستقبال والمرحلة">
          <div className="mb-2 flex flex-wrap items-center gap-2">
            <h3 className="font-semibold">ملف الاستقبال والمرحلة</h3>
            {c.agent_stage_label && <Badge tone="bronze">{c.agent_stage_label}</Badge>}
          </div>
          {c.intake && Object.keys(c.intake).length > 0 ? (
            <dl className="grid gap-x-6 gap-y-1 text-[13px] sm:grid-cols-2">
              {Object.entries(c.intake)
                .filter(([k, v]) => k !== "updated_at" && v !== null && v !== "" && !(Array.isArray(v) && v.length === 0))
                .map(([k, v]) => (
                  <div key={k} className="flex justify-between gap-2 border-b border-line/60 py-1">
                    <dt className="shrink-0 text-ink-soft">{INTAKE_LABEL[k] ?? k}</dt>
                    <dd className="min-w-0 text-end font-semibold text-ink" dir="auto">
                      {Array.isArray(v) ? v.join("، ") : String(v)}
                    </dd>
                  </div>
                ))}
            </dl>
          ) : (
            <p className="text-[13px] text-ink-soft">لم تُجمع معلومات استقبال بعد من هذه المحادثة.</p>
          )}
          {c.memory_summary && <p className="mt-2.5 text-[12.5px] leading-6 text-ink-soft">{c.memory_summary}</p>}
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="الاسم" htmlFor="cn">
          <input id="cn" value={name} onChange={(e) => setName(e.target.value)} className={inputCls} placeholder="اسم الزائرة" />
        </Field>
        <Field label="رقم الجوال" hint={c.contact_is_lid ? "واتساب يخفي رقم من لا تحفظينه؛ يظهر الرقم الحقيقي حين تحفظينه في هاتفكِ." : undefined}>
          <input
            readOnly
            value={c.contact_is_lid ? "مخفي من واتساب" : c.contact_phone ? `+${c.contact_phone}` : "—"}
            dir={c.contact_is_lid ? "rtl" : "ltr"}
            className={inputCls + " bg-sand/50 text-start"}
          />
        </Field>
        <Field label="مرحلة العميلة" htmlFor="st">
          <select
            id="st"
            value={c.lead_stage}
            onChange={(e) => {
              setData({ ...c, lead_stage: e.target.value as LeadStage });
              onSave({ lead_stage: e.target.value }, "حُدّثت المرحلة");
            }}
            className={inputCls}
          >
            {(Object.keys(STAGE_LABEL) as LeadStage[]).map((s) => (
              <option key={s} value={s}>{STAGE_LABEL[s]}</option>
            ))}
          </select>
        </Field>
        <Field label="حالة المحادثة" htmlFor="ss">
          <select
            id="ss"
            value={c.status}
            onChange={(e) => {
              setData({ ...c, status: e.target.value as ConvStatus });
              onSave({ status: e.target.value }, "حُدّثت الحالة");
            }}
            className={inputCls}
          >
            {(Object.keys(STATUS_LABEL) as ConvStatus[]).map((s) => (
              <option key={s} value={s}>{STATUS_LABEL[s]}</option>
            ))}
          </select>
        </Field>
      </div>

      <Field label="ملاحظات خاصة" htmlFor="nt" hint="لا تظهر للزائرة ولا يقرؤها المساعد.">
        <textarea id="nt" rows={3} value={notes} onChange={(e) => setNotes(e.target.value)} className={inputCls} />
      </Field>
      <Btn variant="primary" loading={saving} onClick={() => onSave({ contact_name: name, notes }, "حُفظت البيانات")}>
        حفظ الاسم والملاحظات
      </Btn>

      <div className="rounded-2xl border border-line bg-sand/40 p-4">
        <h3 className="mb-1 font-semibold">تفاصيل النقرة (من أين جاءت؟)</h3>
        <p className="mb-3 text-[13px] leading-6 text-ink-soft">كل ما سجّله الموقع: المصدر، الكلمة التي جاءت منها، الوقت، ومعرّف نقرتها الإعلانية.</p>
        {a ? (
          <dl className="grid gap-x-6 gap-y-2 text-[15px] sm:grid-cols-2">
            {rows.map(([k, v]) => (
              <div key={k} className="flex gap-2 border-b border-line/60 pb-1.5">
                <dt className="w-24 shrink-0 text-ink-soft">{k}</dt>
                <dd className={cx("min-w-0 break-words", k === "الكلمة" && v && "font-semibold text-ink")} dir="auto">{v || "—"}</dd>
              </div>
            ))}
          </dl>
        ) : (
          <p className="text-[15px] text-ink-soft">لا بيانات إسناد (زيارة مباشرة بلا وسائط).</p>
        )}
        {avgCpc != null && (
          <p className="mt-3 rounded-xl bg-white/70 px-3 py-2 text-[13px] leading-6 text-ink-soft">
            متوسط تكلفة النقرة في آخر 7 أيام (تقرير الحملة {reportDate ?? ""}): <b dir="ltr">{avgCpc} {currency}</b>
          </p>
        )}
      </div>

      {geoEvent?.loc && (
        <div className="rounded-2xl border border-line bg-sand/40 p-4">
          <h3 className="mb-2 flex items-center gap-2 font-semibold"><MapPinIcon className="size-5 text-bronze" />الموقع الجغرافي</h3>
          <p className="text-[15px] leading-7">
            سمحت الزائرة بقراءة موقعها التقريبي: <b dir="ltr">{geoEvent.loc.lat}, {geoEvent.loc.lng}</b>
            {geoEvent.loc.accuracy ? ` (±${geoEvent.loc.accuracy} م)` : ""}
          </p>
          <p className="mt-1 text-[13px] text-ink-soft">الوقت: {fmtDate(geoEvent.e.occurred_at ?? geoEvent.e.created_at)}</p>
          <a
            href={earthUrl(geoEvent.loc.lat, geoEvent.loc.lng)}
            target="_blank"
            rel="noreferrer"
            className="mt-2 inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-line bg-white px-4 text-[14px] font-medium text-calm-deep hover:bg-sand"
          >
            فتح على Google Earth ↗
          </a>
        </div>
      )}

      <div className="rounded-2xl border border-line bg-sand/40 p-4">
        <h3 className="mb-2 font-semibold">تسجيل حجز جلسة</h3>
        <p className="mb-3 text-[14px] leading-6 text-ink-soft">يُسجَّل كتحويل «حجز» ويُرسَل لاحقاً إلى Google Ads ليتعلّم من الحالات الجيدة.</p>
        <div className="flex flex-wrap items-end gap-2">
          <div className="w-40">
            <Field label="القيمة (اختياري)" htmlFor="bv">
              <input id="bv" inputMode="decimal" dir="ltr" value={value} onChange={(e) => setValue(e.target.value)} placeholder="0" className={inputCls + " text-left"} />
            </Field>
          </div>
          <Btn variant="bronze" onClick={() => onBook(value ? Number(value) : undefined)}>تسجيل الحجز</Btn>
        </div>
      </div>

      {c.events?.length > 0 && (
        <div>
          <h3 className="mb-2 font-semibold">سجل الأحداث (كل نقرة ووقتها)</h3>
          <ul className="space-y-2 text-[15px]">
            {c.events.map((e, i) => {
              const loc = eventLocation(e);
              const sum = eventSummary(e);
              return (
                <li key={i} className="flex flex-wrap items-start justify-between gap-x-3 gap-y-1 border-b border-line/60 pb-2 last:border-0">
                  <span className="min-w-0">
                    <span className="font-medium">{eventTitle(e)}</span>
                    {sum && <span className="block text-[13px] leading-6 text-ink-soft">{sum}</span>}
                    {loc && <span className="block text-[13px] text-ink-soft" dir="ltr">Geo: {loc.lat}, {loc.lng}</span>}
                  </span>
                  <span className="shrink-0 text-[13px] text-ink-soft">{fmtDate(e.occurred_at ?? e.created_at)}</span>
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </div>
  );
}