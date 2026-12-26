// Patches @whiskeysockets/baileys so a socket can log in with the account LID instead of the
// phone number. WhatsApp Web does this on the first login after pairing; Baileys 7.3.1 always
// sends the phone number, which WhatsApp rejects with 401 / conflict (device_removed) on some
// accounts right after QR pairing. The patch is idempotent and fails the image build if the
// upstream source shape changes, so a Baileys upgrade cannot silently drop it.
import fs from 'node:fs';
import path from 'node:path';

const root = 'node_modules/@whiskeysockets/baileys/lib';

function patch(file, oldText, newText, marker) {
  const full = path.join(root, file);
  let src = fs.readFileSync(full, 'utf8');
  if (src.includes(marker)) {
    console.log(`already patched: ${file}`);
    return;
  }
  if (!src.includes(oldText)) {
    throw new Error(`patch target not found in ${file}`);
  }
  src = src.replace(oldText, newText);
  fs.writeFileSync(full, src);
  console.log(`patched: ${file}`);
}

patch(
  'Utils/validate-connection.js',
  `export const generateLoginNode = (userJid, config) => {
    const { user, device } = jidDecode(userJid);
    const payload = {
        ...getClientPayload(config),
        passive: true,
        pull: true,
        username: +user,
        device: device,
        // TODO: investigate (hard set as false atm)
        lidDbMigrated: false
    };
    return proto.ClientPayload.fromObject(payload);
};`,
  `export const generateLoginNode = (userJid, config, lid) => {
    const { user, device } = jidDecode(userJid);
    const lidUser = lid ? jidDecode(lid)?.user : undefined;
    const payload = {
        ...getClientPayload(config),
        passive: true,
        pull: true,
        username: +(lidUser || user),
        device: device,
        ...(lidUser ? { product: proto.ClientPayload.Product.WHATSAPP_LID } : {}),
        // TODO: investigate (hard set as false atm)
        lidDbMigrated: false
    };
    return proto.ClientPayload.fromObject(payload);
};`,
  'const lidUser = lid ? jidDecode(lid)?.user : undefined;',
);

patch(
  'Socket/socket.js',
  'node = generateLoginNode(creds.me.id, config);',
  'node = generateLoginNode(creds.me.id, config, config.loginWithLid ? creds.me.lid : undefined);',
  'config.loginWithLid ? creds.me.lid',
);

console.log('baileys patches applied');
