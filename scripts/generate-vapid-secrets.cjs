'use strict';

// Generate VAPID and dispatcher secrets locally. The private key and dispatch
// secret are printed once to stdout and must be copied directly into Supabase
// Edge Function Secrets. Never commit the output or paste it into public logs.
const { generateKeyPairSync, randomBytes } = require('node:crypto');

const subject = process.argv[2] || '';
if (!/^(mailto:|https:\/\/)/i.test(subject)) {
  process.stderr.write('Usage: node scripts/generate-vapid-secrets.cjs mailto:YOUR-CONTACT\n');
  process.exit(2);
}

const { privateKey } = generateKeyPairSync('ec', { namedCurve: 'prime256v1' });
const privateJwk = privateKey.export({ format: 'jwk' });
if (!privateJwk.d || !privateJwk.x || !privateJwk.y || privateJwk.crv !== 'P-256') {
  throw new Error('Generated VAPID key did not contain a complete P-256 JWK.');
}

const output = {
  VAPID_PRIVATE_KEY: JSON.stringify(privateJwk),
  VAPID_SUBJECT: subject,
  PUSH_DISPATCH_SECRET: randomBytes(32).toString('base64url')
};
process.stdout.write(JSON.stringify(output, null, 2) + '\n');
