import { execSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');
const TEMPLATE_DIR = path.join(ROOT_DIR, 'apps', '_template');

const EXCLUDED_NAMES = new Set(['node_modules', 'dist', '.DS_Store']);
const TEXT_EXTENSIONS = new Set([
  '.ts',
  '.tsx',
  '.js',
  '.jsx',
  '.mjs',
  '.cjs',
  '.html',
  '.json',
  '.css',
  '.md',
  '.svg',
  '.webmanifest',
]);

function fail(message) {
  console.error(`Error: ${message}`);
  process.exit(1);
}

function replacePlaceholders(dir, slug, displayName) {
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  for (const entry of entries) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      replacePlaceholders(fullPath, slug, displayName);
      continue;
    }

    const ext = path.extname(entry.name);
    if (!TEXT_EXTENSIONS.has(ext)) {
      continue;
    }

    const original = fs.readFileSync(fullPath, 'utf8');
    const updated = original
      .replaceAll('__APP_ID__', slug)
      .replaceAll('__APP_NAME__', displayName);

    if (updated !== original) {
      fs.writeFileSync(fullPath, updated, 'utf8');
    }
  }
}

const [, , rawSlug, ...nameParts] = process.argv;
const slug = rawSlug?.trim();
const displayName = nameParts.join(' ').trim();

if (!slug || !displayName) {
  fail('Usage: pnpm new-app <slug> "<Display Name>"');
}

if (!/^[a-z0-9][a-z0-9-]*$/.test(slug) || slug === '_template') {
  fail(
    `Invalid slug "${slug}". Use lowercase letters, numbers, and hyphens only (e.g., w01-sub-tracker).`,
  );
}

if (!fs.existsSync(TEMPLATE_DIR)) {
  fail(`Template directory not found at ${TEMPLATE_DIR}`);
}

const targetDir = path.join(ROOT_DIR, 'apps', slug);
if (fs.existsSync(targetDir)) {
  fail(`App directory already exists at apps/${slug}`);
}

console.log(`Creating apps/${slug} ("${displayName}") from apps/_template...`);

fs.cpSync(TEMPLATE_DIR, targetDir, {
  recursive: true,
  filter: (src) => {
    const rel = path.relative(TEMPLATE_DIR, src);
    if (!rel) return true;
    const segments = rel.split(path.sep);
    return !segments.some((segment) => EXCLUDED_NAMES.has(segment));
  },
});

replacePlaceholders(targetDir, slug, displayName);

const pkgPath = path.join(targetDir, 'package.json');
const pkg = JSON.parse(fs.readFileSync(pkgPath, 'utf8'));
pkg.name = slug;
fs.writeFileSync(pkgPath, `${JSON.stringify(pkg, null, 2)}\n`, 'utf8');

console.log('Installing workspace dependencies...');
execSync('pnpm install', { cwd: ROOT_DIR, stdio: 'inherit' });

console.log(`\nDone! Created apps/${slug} ("${displayName}").`);
console.log(`Start developing with:\n  pnpm --filter ${slug} dev\n`);
