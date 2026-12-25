// Lists what the code actually declares. No dependencies; reads files only.
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

export const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../../..');

export function inventory(root = ROOT) {
  const files = execFileSync('git', ['-C', root, 'ls-files', '-z'], { encoding: 'utf8' })
    .split('\0').filter((f) => f && !f.startsWith('docs/diagrams/'));
  const read = (f) => readFileSync(join(root, f), 'utf8');
  const found = new Map(); // key -> set of files
  const add = (kind, name, file) => {
    const key = `${kind}:${name}`;
    if (!found.has(key)) found.set(key, new Set());
    found.get(key).add(file);
  };
  const all = (text, re, fn) => { for (const m of text.matchAll(re)) fn(m); };
  const code = files.filter((f) => /\.(py|js|ts|tsx|mjs)$/.test(f) && !/lock|test_/.test(f));

  for (const f of code) {
    const t = read(f);
    if (f.endsWith('.py')) {
      const prefix = t.match(/APIRouter\(\s*prefix="([^"]*)"/)?.[1] ?? '';
      all(t, /@(?:router|app)\.(get|post|put|patch|delete)\(\s*"([^"]*)"/g,
        (m) => add('route', `${m[1].toUpperCase()} ${prefix}${m[2]}`, f));
      all(t, /__tablename__\s*=\s*"([^"]+)"/g, (m) => add('table', m[1], f));
      all(t, /^DB_NAME\s*=\s*"([^"]+)"/gm, (m) => add('store', `cloudant/${m[1]}`, f));
      all(t, /os\.(?:getenv\(|environ\.get\()\s*"([A-Z0-9_]+)"/g, (m) => add('env', m[1], f));
    }
    all(t, /https?:\/\/([a-z0-9.-]+\.[a-z]{2,}|localhost|127\.0\.0\.1)/gi, (m) => add('host', m[1].toLowerCase(), f));
    all(t, /"\$?\{?(IBM_APPID_OAUTH_SERVER_URL)\}?/g, (m) => add('env', m[1], f));
  }
  for (const f of files.filter((f) => f.endsWith('.env.example'))) {
    all(read(f), /^([A-Z0-9_]+)=/gm, (m) => add('env', m[1], f));
  }
  all(read('render.yaml'), /- key: ([A-Z0-9_]+)/g, (m) => add('env', m[1], 'render.yaml'));
  all(read('docker-compose.yml'), /^ {2}([a-z]+):\n(?: {4}.*\n)*? {4}(?:build|image)/gm,
    (m) => add('container', m[1], 'docker-compose.yml'));
  all(read('render.yaml'), /name: ([a-z-]+)/g, (m) => add('service', m[1], 'render.yaml'));

  for (const f of files) {
    const page = f.match(/^landing\/src\/app\/(?:(.*)\/)?page\.tsx$/);
    if (page) add('screen', `site:/${page[1] ?? ''}`, f);
  }
  all(read('platform/index.html'), /id="view-([a-z]+)"/g, (m) => add('screen', `studio:${m[1]}`, 'platform/index.html'));
  const manifest = JSON.parse(read('extension/manifest.json'));
  add('screen', `extension:${manifest.action.default_popup.replace('.html', '')}`, 'extension/manifest.json');
  for (const p of manifest.permissions) add('permission', p, 'extension/manifest.json');
  for (const p of manifest.host_permissions) add('permission', p, 'extension/manifest.json');
  for (const s of manifest.content_scripts) for (const m of s.matches) add('permission', `content:${m}`, 'extension/manifest.json');
  all(read('extension/content.js'), /function (show[A-Za-z]+)\(/g, (m) => add('overlay', m[1], 'extension/content.js'));

  for (const line of read('backend/requirements.txt').split('\n')) {
    const name = line.match(/^[A-Za-z0-9_.-]+/)?.[0];
    if (name) add('dep', `py/${name.toLowerCase()}`, 'backend/requirements.txt');
  }
  const pkg = JSON.parse(read('landing/package.json'));
  for (const name of Object.keys(pkg.dependencies)) add('dep', `npm/${name}`, 'landing/package.json');

  return [...found].map(([key, set]) => ({ key, files: [...set].sort() })).sort((a, b) => a.key.localeCompare(b.key));
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const items = inventory();
  if (process.argv.includes('--write')) {
    writeFileSync(join(ROOT, 'docs/diagrams/model/inventory.json'), JSON.stringify(items, null, 1) + '\n');
  }
  for (const i of items) console.log(i.key, ' <- ', i.files.join(', '));
  console.log(items.length, 'items');
}
