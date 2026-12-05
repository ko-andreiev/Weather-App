// Builds the self-hosted Material Symbols font: only the icons the app uses, FILL axis 0..1.
//
//   node scripts/icon-font.mjs          download the font for the icons found in src/
//   node scripts/icon-font.mjs --check  fail if src/ uses an icon the font does not have
//
// Icons are found in templates (`<mat-icon>name</mat-icon>`) and in TypeScript object literals
// (`icon: 'name'`, `nightIcon: 'name'`). An icon name built any other way is not found: add it
// to EXTRA_ICONS. The list of icons in the font is kept next to it, so `--check` (part of
// `npm run lint`) works offline.

import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const SRC = 'src';
const FONT_FILE = 'src/fonts/material-symbols-outlined.woff2';
const LIST_FILE = 'src/fonts/material-symbols-outlined.txt';
const EXTRA_ICONS = [];
// Google Fonts picks the font format by browser; this one gets woff2.
const USER_AGENT =
  'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36';

const TEMPLATE_ICON = /<mat-icon\b[^>]*>\s*([a-z0-9_]+)\s*<\/mat-icon>/g;
const CODE_ICON = /\b(?:icon|nightIcon)\s*:\s*'([a-z0-9_]+)'/g;

function sourceFiles(dir) {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) {
      return sourceFiles(path);
    }
    return /\.(html|ts)$/.test(entry.name) && !entry.name.endsWith('.spec.ts') ? [path] : [];
  });
}

function usedIcons() {
  const names = new Set(EXTRA_ICONS);
  for (const file of sourceFiles(SRC)) {
    const text = readFileSync(file, 'utf8');
    const pattern = file.endsWith('.html') ? TEMPLATE_ICON : CODE_ICON;
    for (const match of text.matchAll(pattern)) {
      names.add(match[1]);
    }
  }
  return [...names].sort();
}

function fontIcons() {
  try {
    return readFileSync(LIST_FILE, 'utf8').split('\n').filter(Boolean);
  } catch {
    return [];
  }
}

async function download(icons) {
  const css2 =
    'https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:FILL@0..1' +
    `&icon_names=${icons.join(',')}&display=block`;
  const css = await (await fetch(css2, { headers: { 'User-Agent': USER_AGENT } })).text();
  const url = /src:\s*url\(([^)]+)\)\s*format\('woff2'\)/.exec(css)?.[1];
  if (!url) {
    throw new Error(`No woff2 font in the Google Fonts answer:\n${css}`);
  }
  const font = Buffer.from(await (await fetch(url)).arrayBuffer());
  writeFileSync(FONT_FILE, font);
  writeFileSync(LIST_FILE, `${icons.join('\n')}\n`);
  console.log(`${FONT_FILE}: ${icons.length} icons, ${font.length} bytes`);
}

const icons = usedIcons();
if (process.argv.includes('--check')) {
  const inFont = new Set(fontIcons());
  const missing = icons.filter((name) => !inFont.has(name));
  if (missing.length > 0) {
    console.error(
      `Icons missing from ${FONT_FILE}: ${missing.join(', ')}.\n` +
        'Run `npm run icons` to rebuild the font.',
    );
    process.exit(1);
  }
} else {
  await download(icons);
}
