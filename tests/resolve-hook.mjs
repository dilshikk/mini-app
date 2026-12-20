// Учит Node алиасу `@/` из tsconfig и импортам без расширения (как в Next.js).
import { existsSync, statSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const SRC = new URL('../src/', import.meta.url);
const SUFFIXES = ['', '.ts', '.tsx', '/index.ts', '/index.tsx'];

function findFile(base) {
  for (const suffix of SUFFIXES) {
    const url = new URL(base.href + suffix);
    const path = fileURLToPath(url);
    if (existsSync(path) && statSync(path).isFile()) return url.href;
  }
  return null;
}

export async function resolve(specifier, context, next) {
  const isAlias = specifier.startsWith('@/');
  const isRelative = specifier.startsWith('./') || specifier.startsWith('../');
  if (isAlias || (isRelative && context.parentURL?.startsWith('file:'))) {
    const base = isAlias ? new URL(specifier.slice(2), SRC) : new URL(specifier, context.parentURL);
    const found = findFile(base);
    if (found) return { url: found, shortCircuit: true };
  }
  return next(specifier, context);
}
