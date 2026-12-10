'use strict';

// Generate Cloudflare Web Push VAPID values locally.
// Never commit this output, paste it into GitHub, or expose the private key.
const { generateKeyPairSync } = require('node:crypto');

const subject = process.argv[2] || '';
if (!/^(mailto:|https:\/\/)/i.test(subject)) {
  process.stderr.write('Usage: node cloudflare/scripts/generate-vapid-keys.cjs mailto:YOUR-CONTACT\n');
  process.exit(2);
}

const { privateKey } = generateKeyPairSync('ec', { namedCurve: 'prime256v1' });
const jwk = privateKey.export({ format: 'jwk' });
if (!jwk.d || !jwk.x || !jwk.y || jwk.crv !== 'P-256') {
  throw new Error('Generated VAPID key did not contain a complete P-256 JWK.');
}

const publicKey = Buffer.concat([
  Buffer.from([0x04]),
  Buffer.from(jwk.x, 'base64url'),
  Buffer.from(jwk.y, 'base64url'),
]).toString('base64url');

process.stdout.write(JSON.stringify({
  VAPID_PUBLIC_KEY: publicKey,
  VAPID_PRIVATE_KEY: jwk.d,
  VAPID_SUBJECT: subject,
}, null, 2) + '\n');
