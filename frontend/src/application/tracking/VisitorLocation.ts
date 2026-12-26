import type { StoragePort } from "@/domain/ports/StoragePort";
import type { GeoPosition } from "@/application/tracking/LocationSharer";

export type StoredGeo = GeoPosition & { at: string };

const GEO_KEY = "jw_geo";

/**
 * يخزن الإحداثيات التي سمحت بها الزائرة في متصفحها فقط (تُرسل مع نبضة الحضور
 * ومع رابط واتساب، ولا تُربط بأي بيانات شخصية أخرى).
 */
export class VisitorLocation {
  constructor(private readonly storage: StoragePort) {}

  get(): StoredGeo | null {
    const raw = this.storage.get(GEO_KEY);
    if (!raw) return null;
    try {
      const g = JSON.parse(raw) as StoredGeo;
      if (typeof g.lat !== "number" || typeof g.lng !== "number") return null;
      if (!Number.isFinite(g.lat) || !Number.isFinite(g.lng)) return null;
      return g;
    } catch {
      return null;
    }
  }

  save(pos: GeoPosition): StoredGeo {
    const stored: StoredGeo = { ...pos, at: new Date().toISOString() };
    this.storage.set(GEO_KEY, JSON.stringify(stored));
    return stored;
  }

  clear(): void {
    this.storage.remove(GEO_KEY);
  }

  static mapsUrl(g: Pick<GeoPosition, "lat" | "lng">): string {
    return `https://maps.google.com/?q=${g.lat},${g.lng}`;
  }

  static whatsappLine(g: Pick<GeoPosition, "lat" | "lng">): string {
    return `موقعي التقريبي: ${VisitorLocation.mapsUrl(g)}`;
  }
}
