export type GeoPosition = { lat: number; lng: number; accuracy?: number };

/**
 * طلب الوصول للموقع الجغرافي التقريبي من المتصفح (بموافقة صريحة من الزائرة).
 * يُسجَّل كحدث تتبّع ضمن المحادثة (نفس القناة المتاحة في الـ API الحالي) ليظهر في لوحة الإدارة مع الوقت.
 */
export class LocationSharer {
  constructor(private readonly emit: (params: Record<string, unknown>) => void) {}

  isSupported(): boolean {
    return typeof navigator !== "undefined" && "geolocation" in navigator;
  }

  request(extra?: Record<string, unknown>): Promise<GeoPosition> {
    return new Promise((resolve, reject) => {
      if (!this.isSupported()) {
        reject(new Error("هذا المتصفح لا يدعم تحديد الموقع."));
        return;
      }
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          const geo: GeoPosition = {
            lat: Number(pos.coords.latitude.toFixed(5)),
            lng: Number(pos.coords.longitude.toFixed(5)),
            accuracy: Math.round(pos.coords.accuracy),
          };
          this.emit({ target: "geolocation", geo_lat: geo.lat, geo_lng: geo.lng, geo_accuracy: geo.accuracy, ...(extra ?? {}) });
          resolve(geo);
        },
        (err) => {
          const msg =
            err.code === err.PERMISSION_DENIED
              ? "لم يُسمح بالوصول للموقع الجغرافي — تقدّرين تسمحين من إعدادات المتصفح."
              : err.code === err.TIMEOUT
                ? "انتهى وقت تحديد الموقع، حاولي مرة أخرى."
                : "تعذّر تحديد الموقع الآن.";
          reject(new Error(msg));
        },
        { enableHighAccuracy: false, timeout: 8000, maximumAge: 300000 },
      );
    });
  }
}
