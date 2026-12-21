import { execSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');
const APPS_DIR = path.join(ROOT_DIR, 'apps');
const HUB_DIR = path.join(APPS_DIR, 'hub');
const OUT_DIR = path.join(ROOT_DIR, 'dist-site');

const EXCLUDED_APPS = new Set(['_template', 'hub']);

function getAppSlugs() {
  const entries = fs.readdirSync(APPS_DIR, { withFileTypes: true });
  return entries
    .filter((entry) => entry.isDirectory() && !EXCLUDED_APPS.has(entry.name))
    .filter((entry) =>
      fs.existsSync(path.join(APPS_DIR, entry.name, 'package.json')),
    )
    .map((entry) => entry.name)
    .sort();
}

function getPackageName(appDir, fallback) {
  const pkg = JSON.parse(
    fs.readFileSync(path.join(appDir, 'package.json'), 'utf8'),
  );
  return typeof pkg.name === 'string' && pkg.name ? pkg.name : fallback;
}

if (!fs.existsSync(path.join(HUB_DIR, 'package.json'))) {
  console.error('Error: apps/hub/package.json not found.');
  process.exit(1);
}

const appSlugs = getAppSlugs();
console.log(
  `Building site: hub + ${appSlugs.length} app(s) (${appSlugs.join(', ') || 'none'})`,
);

// Build hub
const hubPkgName = getPackageName(HUB_DIR, 'hub');
console.log(`\n→ Building ${hubPkgName}...`);
execSync(`pnpm --filter ${hubPkgName} build`, {
  cwd: ROOT_DIR,
  stdio: 'inherit',
});

// Build every published app
for (const slug of appSlugs) {
  const appDir = path.join(APPS_DIR, slug);
  const pkgName = getPackageName(appDir, slug);
  console.log(`\n→ Building ${pkgName} (${slug})...`);
  execSync(`pnpm --filter ${pkgName} build`, {
    cwd: ROOT_DIR,
    stdio: 'inherit',
  });
}

// Assemble dist-site/
console.log('\n→ Assembling dist-site/...');
fs.rmSync(OUT_DIR, { recursive: true, force: true });
fs.mkdirSync(OUT_DIR, { recursive: true });

const hubDist = path.join(HUB_DIR, 'dist');
if (!fs.existsSync(hubDist)) {
  console.error(`Error: Missing build output at ${hubDist}`);
  process.exit(1);
}
fs.cpSync(hubDist, OUT_DIR, { recursive: true });

for (const slug of appSlugs) {
  const appDist = path.join(APPS_DIR, slug, 'dist');
  if (!fs.existsSync(appDist)) {
    console.error(`Error: Missing build output at ${appDist}`);
    process.exit(1);
  }
  fs.cpSync(appDist, path.join(OUT_DIR, slug), { recursive: true });
}

console.log('\nSite assembled successfully in dist-site/:');
console.log('  /                  (apps/hub)');
for (const slug of appSlugs) {
  console.log(`  /${slug}/`.padEnd(22) + `(apps/${slug})`);
}
