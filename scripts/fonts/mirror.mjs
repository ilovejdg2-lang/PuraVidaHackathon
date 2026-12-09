/**
 * Espeja las fuentes de `design/fonts/*.woff2` (canónico) hacia
 * `apps/web/public/fonts/` (gitignored) para que Next las sirva en runtime.
 * Se ejecuta en `predev`/`prebuild`.
 */
import { cp, mkdir, readdir } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const src = path.join(root, 'design/fonts');
const dest = path.join(root, 'apps/web/public/fonts');

await mkdir(dest, { recursive: true });
for (const f of await readdir(src)) {
  if (f.endsWith('.woff2')) {
    await cp(path.join(src, f), path.join(dest, f));
  }
}
console.log('mirrored design/fonts -> apps/web/public/fonts');
