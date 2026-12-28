"use client";

import { useMemo, useState } from "react";
import type { AssistantSettings } from "@/domain/admin/types";
import {
  SITE_CONTENT_DEFAULTS, diffContent, flattenContent, getByPath, mergeContent, setByPath,
  type SiteContent,
} from "@/content/siteDefaults";
import { get, put } from "@/infrastructure/admin/AdminHttpClient";
import { useResource } from "@/application/admin/useResource";
import type { CmsSectionDef } from "@/presentation/admin/cms/sections";
import { useToast } from "@/presentation/admin/primitives";

const clone = <T,>(v: T): T => JSON.parse(JSON.stringify(v)) as T;

function setSubtree<T>(root: T, path: string, value: unknown): T {
  const next = clone(root) as Record<string, unknown>;
  const keys = path.split(".");
  let cur: Record<string, unknown> = next;
  for (const k of keys.slice(0, -1)) {
    cur = cur[k] as Record<string, unknown>;
  }
  cur[keys[keys.length - 1]] = clone(value);
  return next as T;
}

const inSection = (path: string, sectionPath: string) =>
  path === sectionPath || path.startsWith(`${sectionPath}.`);

/**
 * خطاف محتوى الموقع (CMS): يحمّل الإعدادات، يدمج المحفوظ فوق الافتراضي،
 * ويدير التعديلات والحفظ (فروقات فقط) والاستعادة لكل قسم وحقل.
 * الحفظ يرسل لقطة الإعدادات كما هي مع فروقات المحتوى الجديدة حتى لا يمسّ إعدادات المساعد.
 */
export function useSiteContent() {
  const toast = useToast();
  const { data, error, loading, reload, setData } = useResource(() => get<AssistantSettings>("/admin/assistant"), []);
  const [edits, setEdits] = useState<SiteContent | null>(null);
  const [saving, setSaving] = useState(false);

  const saved = useMemo<SiteContent>(() => {
    const raw = data?.site_content && !Array.isArray(data.site_content) ? data.site_content : {};
    return mergeContent(SITE_CONTENT_DEFAULTS, raw);
  }, [data]);

  const content = edits ?? saved;

  const modifiedLeaves = useMemo(() => {
    const savedLeaves = new Map(flattenContent(saved).map((l) => [l.path, l.value]));
    return flattenContent(content).filter((l) => savedLeaves.get(l.path) !== l.value);
  }, [content, saved]);

  const sectionModified = (section: CmsSectionDef) =>
    modifiedLeaves.filter((l) => inSection(l.path, section.path));

  const sectionFieldCount = (section: CmsSectionDef) =>
    flattenContent(content).filter((l) => inSection(l.path, section.path)).length;

  function setField(path: string, value: string) {
    setEdits(setByPath(content, path, value));
  }

  function resetField(path: string) {
    const savedValue = getByPath(saved, path);
    if (typeof savedValue === "string") setEdits(setByPath(content, path, savedValue));
  }

  function resetSection(section: CmsSectionDef) {
    setEdits(setSubtree(content, section.path, getByPath(saved, section.path)));
  }

  async function save() {
    if (!data) return;
    setSaving(true);
    try {
      const diff = (diffContent(SITE_CONTENT_DEFAULTS, content) ?? {}) as Record<string, unknown>;
      const r = await put<AssistantSettings>("/admin/assistant", { ...data, site_content: diff });
      setData(r);
      setEdits(null);
      toast("ok", "حُفظ محتوى الموقع — يظهر على الموقع مباشرة خلال ثوانٍ");
    } catch (e) {
      toast("err", e instanceof Error ? e.message : "تعذّر الحفظ");
    } finally {
      setSaving(false);
    }
  }

  const dirty = modifiedLeaves.length > 0;

  return {
    ready: !!data,
    loading,
    error,
    reload,
    content,
    saved,
    saving,
    dirty,
    modifiedLeaves,
    sectionModified,
    sectionFieldCount,
    setField,
    resetField,
    resetSection,
    save,
    discard: () => setEdits(null),
  };
}

export type SiteContentStore = ReturnType<typeof useSiteContent>;
