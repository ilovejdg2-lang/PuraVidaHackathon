// check-titles.mjs — enforcement de taxonomía atomic pillar-first.
//
// El título de cada story DEBE ser <Pillar>/<AtomicLevel>/<Component>, donde
// <Pillar> y <AtomicLevel> están definidos en `.atomic-design-rules.json`.
// Este script se ejecuta vía `pnpm storybook:check-titles` (y en CI).
//
// Uso: node scripts/stories/check-titles.mjs

import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const rules = JSON.parse(readFileSync(join(root, '.atomic-design-rules.json'), 'utf8'));

const PILLARS = new Set(rules.pillars);
const LEVELS = new Set(rules.atomicLevels);

function walk(dir, out = []) {
  for (const entry of readdirSync(dir)) {
    const p = join(dir, entry);
    if (entry === 'node_modules' || entry.startsWith('.')) continue;
    if (statSync(p).isDirectory()) walk(p, out);
    else if (/\.stories\.(ts|tsx|js|jsx)$/.test(entry)) out.push(p);
  }
  return out;
}

function extractTitle(file) {
  const src = readFileSync(file, 'utf8');
  // título del meta (CSF3/4): title: 'A/B/C'
  const m = src.match(/title:\s*['"]([^'"]+)['"]/);
  return m ? m[1] : null;
}

const files = walk(join(root, 'src'));
const violations = [];

for (const file of files) {
  const title = extractTitle(file);
  if (!title) {
    violations.push(`${file}: no se encontró un título en el meta (title: '...')`);
    continue;
  }
  const [pillar, level, ...rest] = title.split('/');
  if (!PILLARS.has(pillar)) {
    violations.push(`${file}: pillar "${pillar}" no está en .atomic-design-rules.json (${title})`);
  }
  if (!LEVELS.has(level)) {
    violations.push(`${file}: atomic level "${level}" no está en .atomic-design-rules.json (${title})`);
  }
  if (rest.length === 0) {
    violations.push(`${file}: falta el componente en el título (${title}). Formato: <Pillar>/<AtomicLevel>/<Component>`);
  }
}

if (violations.length > 0) {
  console.error('Error: violaciones de taxonomía de stories:');
  for (const v of violations) console.error(`  - ${v}`);
  process.exit(1);
}

console.log(`OK: ${files.length} stories con títulos válidos (atomic pillar-first).`);
