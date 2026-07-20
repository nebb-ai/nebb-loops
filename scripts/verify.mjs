import { createHash, verify } from 'node:crypto';
import { readFile } from 'node:fs/promises';

const bytes = await readFile(new URL('../dist/nebb-official-pack.json', import.meta.url));
const signature = JSON.parse(await readFile(new URL('../dist/nebb-official-pack.sig', import.meta.url), 'utf8'));
if (signature.algorithm !== 'ed25519' || signature.keyId !== 'nebb-official-2026-01') throw new Error('unsupported signature metadata');
const publicKey = await readFile(new URL(`../keys/${signature.keyId}.pem`, import.meta.url), 'utf8');
const digest = createHash('sha256').update(bytes).digest('hex');
if (digest !== signature.sha256) throw new Error('signature digest does not match the exact Pack bytes');
if (!verify(null, bytes, publicKey, Buffer.from(signature.signature, 'base64'))) throw new Error('Ed25519 signature verification failed');
console.log(`verified ${signature.keyId} ${digest}`);
