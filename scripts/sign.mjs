import { createHash, sign } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';

const key = process.env.NEBB_LOOPS_SIGNING_KEY;
if (!key) throw new Error('NEBB_LOOPS_SIGNING_KEY is required');
const bytes = await readFile(new URL('../dist/nebb-official-pack.json', import.meta.url));
const document = {
  algorithm: 'ed25519',
  keyId: 'nebb-official-2026-01',
  sha256: createHash('sha256').update(bytes).digest('hex'),
  signature: sign(null, bytes, key).toString('base64'),
};
await mkdir(new URL('../dist/', import.meta.url), { recursive: true });
await writeFile(new URL('../dist/nebb-official-pack.sig', import.meta.url), `${JSON.stringify(document, null, 2)}\n`, { flag: 'wx' });
