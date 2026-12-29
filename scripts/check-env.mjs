import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..');

const SOT_FILES = [
  'source_of_truth/SOURCE_OF_TRUTH (1).md',
  'source_of_truth/TECHNICAL_ARCHITECTURE (1).md',
  'source_of_truth/DEVELOPMENT_PROGRESS (1).md',
];

const STITCH_BASE = path.join(
  ROOT,
  'reference',
  'stitch_projonmo_cricket_league_platform',
  'stitch_projonmo_cricket_league_platform'
);

const TOOLS = [
  { name: 'node', args: ['-v'], required: true },
  { name: 'npm', args: ['-v'], required: true },
  { name: 'git', args: ['--version'], required: false },
  { name: 'flutter', args: ['--version'], required: false },
  { name: 'dart', args: ['--version'], required: false },
  { name: 'psql', args: ['--version'], required: false },
  { name: 'docker', args: ['--version'], required: false },
  { name: 'java', args: ['-version'], required: false },
  { name: 'adb', args: ['version'], required: false },
];

let failed = false;

console.log('=== PCL Environment & Reference Check ===');

for (const tool of TOOLS) {
  try {
    const out = execFileSync(tool.name, tool.args, {
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'pipe'],
      timeout: 15000,
      shell: process.platform === 'win32',
    })
      .split('\n')[0]
      .trim();
    console.log(`[OK]   ${tool.name}: ${out}`);
  } catch {
    const tag = tool.required ? '[FAIL]' : '[MISS]';
    if (tool.required) failed = true;
    console.log(`${tag} ${tool.name}: not available`);
  }
}

console.log('\n=== Source of Truth & Design Reference ===');

for (const rel of SOT_FILES) {
  const ok = fs.existsSync(path.join(ROOT, rel));
  if (!ok) failed = true;
  console.log(`${ok ? '[OK]  ' : '[FAIL]'} ${rel}`);
}

const designSystem = path.join(STITCH_BASE, 'pcl_design_system.md');
const dsOk = fs.existsSync(designSystem);
if (!dsOk) failed = true;
console.log(`${dsOk ? '[OK]  ' : '[FAIL]'} reference/.../pcl_design_system.md`);

if (fs.existsSync(STITCH_BASE)) {
  const dirs = fs
    .readdirSync(STITCH_BASE)
    .filter((name) => fs.statSync(path.join(STITCH_BASE, name)).isDirectory())
    .sort();
  let missingHtml = 0;
  let missingImgs = 0;
  let imgRefs = 0;

  for (const dir of dirs) {
    const htmlPath = path.join(STITCH_BASE, dir, 'code.html');
    if (!fs.existsSync(htmlPath)) {
      missingHtml += 1;
      continue;
    }
    const html = fs.readFileSync(htmlPath, 'utf8');
    for (const match of html.matchAll(/src=["']([^"']+)["']/g)) {
      const src = match[1];
      if (!src.startsWith('http') && !src.startsWith('data:')) {
        imgRefs += 1;
        if (!fs.existsSync(path.join(STITCH_BASE, dir, src))) {
          missingImgs += 1;
        }
      }
    }
  }

  if (missingHtml > 0 || missingImgs > 0) failed = true;
  console.log(
    `[${missingHtml === 0 && missingImgs === 0 ? 'OK' : 'FAIL'}]  Stitch screens: ${dirs.length} | missing code.html: ${missingHtml} | local imgs checked: ${imgRefs} | missing imgs: ${missingImgs}`
  );
} else {
  failed = true;
  console.log('[FAIL] Stitch reference directory not found');
}

const projectDocs = [
  'AGENTS.md',
  'README.md',
  '.github/PULL_REQUEST_TEMPLATE.md',
  'docs/PHASE_0_SETUP_GUIDE.md',
  'docs/DOMAIN_RULES.md',
  'docs/ADR_PHASE_1.md',
  'apps/README.md',
  'packages/README.md',
  'backend/README.md',
  'database/README.md',
  'tests/README.md',
];
console.log('\n=== Project Configuration ===');
for (const rel of projectDocs) {
  const ok = fs.existsSync(path.join(ROOT, rel));
  if (!ok) failed = true;
  console.log(`${ok ? '[OK]  ' : '[FAIL]'} ${rel}`);
}

const hasGit = fs.existsSync(path.join(ROOT, '.git'));
console.log(`${hasGit ? '[OK]  ' : '[INFO]'} .git repository: ${hasGit ? 'initialized' : 'not initialized yet'}`);

if (failed) {
  console.error('\nVerification FAILED — see [FAIL] entries above.');
  process.exit(1);
}
console.log('\nVerification PASSED (note [MISS] items require local/external setup before Flutter/PostgreSQL phases).');
