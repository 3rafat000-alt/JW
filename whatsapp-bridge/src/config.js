export const config = {
  port: Number(process.env.PORT || 3101),
  host: process.env.HOST || '127.0.0.1',
  secret: process.env.WHATSAPP_BRIDGE_SECRET || '',
  laravelUrl: (process.env.LARAVEL_URL || 'http://jw.local').replace(/\/$/, ''),
  authDir: process.env.AUTH_DIR || './auth',
};
if (!config.secret) {
  console.error('WHATSAPP_BRIDGE_SECRET مطلوب (نفس القيمة في backend/.env).');
  process.exit(1);
}
