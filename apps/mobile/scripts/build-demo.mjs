#!/usr/bin/env node
// Makieta funkcjonalna: aplikacja w trybie demonstracyjnym (bez kluczy Supabase) jako JEDEN plik HTML.
// Użycie: npm run build:demo -w @budmat/mobile  →  apps/mobile/dist-demo/index.html
import { execSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, extname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const out = join(root, '.demo-export');
const dist = join(root, 'dist-demo');
rmSync(out, { recursive: true, force: true });

execSync(`npx expo export --platform web --output-dir ${out} --clear`, {
  cwd: root, stdio: 'inherit',
  env: { ...process.env, CI: '1', BUDMAT_DEMO_BUILD: '1', EXPO_PUBLIC_SUPABASE_URL: '', EXPO_PUBLIC_SUPABASE_ANON_KEY: '' },
});

const mime = { '.png': 'image/png', '.jpg': 'image/jpeg', '.ttf': 'font/ttf', '.otf': 'font/otf', '.woff2': 'font/woff2', '.svg': 'image/svg+xml', '.ico': 'image/x-icon' };
const dataUri = (p) => `data:${mime[extname(p).toLowerCase()] ?? 'application/octet-stream'};base64,${readFileSync(p).toString('base64')}`;

let html = readFileSync(join(out, 'index.html'), 'utf8');
const scripts = [...html.matchAll(/<script src="([^"]+)"[^>]*><\/script>/g)];
if (scripts.some(([, src]) => !existsSync(join(out, decodeURIComponent(src))))) throw new Error('Brak pliku skryptu w eksporcie');

let js = scripts.map(([, src]) => readFileSync(join(out, decodeURIComponent(src)), 'utf8')).join('\n;\n');
// Obrazki i fonty zapisane w kodzie jako "/assets/..." zamieniamy na data: URI.
let n = 0;
js = js.replace(/"\/assets\/([^"?]+)(\?[^"]*)?"/g, (m, p) => {
  const file = join(out, 'assets', decodeURIComponent(p));
  if (!existsSync(file)) return m;
  n++;
  return JSON.stringify(dataUri(file));
});
for (const [tag] of scripts) html = html.replace(tag, () => '');
for (const [tag, href] of html.matchAll(/<link rel="stylesheet" href="([^"]+)"[^>]*>/g)) {
  const css = readFileSync(join(out, decodeURIComponent(href)), 'utf8');
  html = html.replace(tag, () => `<style>${css}</style>`);
}
html = html.replace(/<link rel="icon"[^>]*>/, '');
// Expo Router czyta ścieżkę adresu: w ramce makiety zaczynamy zawsze od "/".
const boot = `<script>try{history.replaceState(null,'','/'+location.search)}catch(e){}</script>`;
// Zamiana funkcją, nie tekstem: kod zawiera sekwencje $' i $` , które String.replace traktuje jak wzorce.
const inline = `<script>${js.replace(/<\/script/gi, () => '<\\/script').replace(/<!--/g, () => '<\\!--')}</script>`;
html = html.replace('<head>', () => `<head>${boot}`).replace(/<link rel="preload"[^>]*>/g, () => '').replace('</body>', () => `${inline}</body>`);

mkdirSync(dist, { recursive: true });
writeFileSync(join(dist, 'index.html'), html);
rmSync(out, { recursive: true, force: true });
console.log(`Makieta: ${join(dist, 'index.html')} (${(html.length / 1048576).toFixed(1)} MB, osadzonych plików: ${n})`);
