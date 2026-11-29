/**
 * عامل الخدمة للوحة: يستقبل إشعارات الدفع ويعرضها (اهتزاز، وإبقاء إشعارات الأمان ظاهرة)،
 * وينقل النقر إلى اللوحة. لا يخزّن أي صفحات مؤقتاً (اللوحة تعرض بيانات حيّة).
 * يُخدَّم من /admin/sw.js مع Service-Worker-Allowed لنطاق /admin.
 */
export const dynamic = "force-static";

const SW = `
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', () => {}); // بلا تخزين مؤقت: مجرد معالج لتأهيل التثبيت

self.addEventListener('push', (event) => {
  let d = {};
  try { d = event.data ? event.data.json() : {}; } catch (e) { d = { body: event.data ? event.data.text() : '' }; }
  const urgent = !!d.urgent;
  event.waitUntil(self.registration.showNotification(d.title || 'لوحة جواهر', {
    body: d.body || '',
    icon: '/admin-icons/icon-192.png',
    badge: '/admin-icons/badge-72.png',
    tag: d.tag || 'jw',
    renotify: true,
    dir: 'rtl',
    lang: 'ar',
    vibrate: urgent ? [300, 100, 300, 100, 300] : [120, 60, 120],
    requireInteraction: urgent,
    data: { url: d.url || '/admin' },
  }));
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const url = (event.notification.data && event.notification.data.url) || '/admin';
  event.waitUntil((async () => {
    const all = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    for (const c of all) {
      if (c.url.includes('/admin') && 'focus' in c) {
        await c.focus();
        if ('navigate' in c) { try { await c.navigate(url); } catch (e) {} }
        return;
      }
    }
    await self.clients.openWindow(url);
  })());
});
`;

export function GET() {
  return new Response(SW, {
    headers: {
      "Content-Type": "application/javascript; charset=utf-8",
      "Service-Worker-Allowed": "/admin",
      "Cache-Control": "no-cache",
    },
  });
}
