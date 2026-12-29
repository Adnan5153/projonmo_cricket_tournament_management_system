import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..');

const MAX_RULE_BYTES = 24000;
const VALID_TRIGGERS = new Set(['always_on', 'model_decision', 'glob', 'manual']);

const EXPECTED_RULES = [
  'project-overview.md',
  'architecture-rules.md',
  'coding-standards.md',
  'security-rules.md',
  'testing-rules.md',
];

const EXPECTED_SKILLS = [
  'pcl-flutter-engineering',
  'pcl-nestjs-backend',
  'pcl-postgresql-database',
  'pcl-cricket-scoring-domain',
  'pcl-stitch-to-flutter',
  'pcl-api-realtime-integration',
  'pcl-security-engineering',
  'pcl-testing-qa',
  'pcl-devops-infrastructure',
];

const SECRET_PATTERNS = [
  /AIza[0-9A-Za-z_-]{30,}/,
  /AQ\.[0-9A-Za-z_-]{20,}/,
  /ghp_[0-9A-Za-z]{20,}/,
  /github_pat_[0-9A-Za-z_]{20,}/,
  /sk-[0-9A-Za-z]{20,}/,
  /postgres(ql)?:\/\/[^/\s:@]+:[^@\s]+@/i,
];

let failed = false;

function parseFrontmatter(content) {
  const match = content.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n/);
  if (!match) return null;
  const block = match[1];
  const data = {};
  const lines = block.split(/\r?\n/);
  let currentKey = null;
  for (const line of lines) {
    const kv = line.match(/^([a-zA-Z0-9_-]+):\s*(.*)$/);
    if (kv) {
      currentKey = kv[1];
      const val = kv[2].trim();
      data[currentKey] = val === '>-' || val === '|' ? '' : val;
    } else if (currentKey && line.startsWith('  ')) {
      data[currentKey] = `${data[currentKey]} ${line.trim()}`.trim();
    }
  }
  return data;
}

function checkNoSecrets(filePath, content) {
  for (const re of SECRET_PATTERNS) {
    if (re.test(content)) {
      console.log(`[FAIL] Potential secret detected in ${path.relative(ROOT, filePath)}`);
      failed = true;
    }
  }
}

console.log('=== PCL Antigravity Agent Setup Verification ===');

// 1. Root AGENTS.md
const agentsMdPath = path.join(ROOT, 'AGENTS.md');
if (!fs.existsSync(agentsMdPath)) {
  console.log('[FAIL] Missing AGENTS.md');
  failed = true;
} else {
  const buf = fs.readFileSync(agentsMdPath);
  const text = buf.toString('utf8');
  const sizeOk = buf.byteLength <= MAX_RULE_BYTES;
  if (!sizeOk) failed = true;
  console.log(`${sizeOk ? '[OK]  ' : '[FAIL]'} AGENTS.md (${buf.byteLength} / ${MAX_RULE_BYTES} bytes)`);
  checkNoSecrets(agentsMdPath, text);
}

// 2. Modular rules under .agents/rules/
console.log('\n--- .agents/rules/ ---');
for (const file of EXPECTED_RULES) {
  const full = path.join(ROOT, '.agents', 'rules', file);
  if (!fs.existsSync(full)) {
    console.log(`[FAIL] Missing rule: .agents/rules/${file}`);
    failed = true;
    continue;
  }
  const buf = fs.readFileSync(full);
  const text = buf.toString('utf8');
  const fm = parseFrontmatter(text);
  const sizeOk = buf.byteLength <= MAX_RULE_BYTES;
  const fmOk = Boolean(fm && fm.description && fm.trigger && VALID_TRIGGERS.has(fm.trigger));
  if (!sizeOk || !fmOk) failed = true;
  console.log(
    `${sizeOk && fmOk ? '[OK]  ' : '[FAIL]'} ${file} (trigger=${fm?.trigger ?? 'MISSING'}, ${buf.byteLength} bytes)`
  );
  checkNoSecrets(full, text);
}

// 3. Skills under .agents/skills/
console.log('\n--- .agents/skills/ ---');
for (const skill of EXPECTED_SKILLS) {
  const full = path.join(ROOT, '.agents', 'skills', skill, 'SKILL.md');
  if (!fs.existsSync(full)) {
    console.log(`[FAIL] Missing skill: .agents/skills/${skill}/SKILL.md`);
    failed = true;
    continue;
  }
  const text = fs.readFileSync(full, 'utf8');
  const fm = parseFrontmatter(text);
  const nameOk = Boolean(fm && fm.name === skill && /^[a-z0-9-]+$/.test(fm.name));
  const descOk = Boolean(fm && fm.description && fm.description.length >= 20);
  if (!nameOk || !descOk) failed = true;
  console.log(
    `${nameOk && descOk ? '[OK]  ' : '[FAIL]'} ${skill} (nameOk=${nameOk}, descLen=${fm?.description?.length ?? 0})`
  );
  checkNoSecrets(full, text);
}

// 4. Verify canonical docs remain intact
console.log('\n--- Source of Truth & Design Reference Presence ---');
const requiredRefs = [
  'source_of_truth/SOURCE_OF_TRUTH (1).md',
  'source_of_truth/TECHNICAL_ARCHITECTURE (1).md',
  'source_of_truth/DEVELOPMENT_PROGRESS (1).md',
  'docs/DOMAIN_RULES.md',
  'docs/ADR_PHASE_1.md',
  'reference/stitch_projonmo_cricket_league_platform/stitch_projonmo_cricket_league_platform/pcl_design_system.md',
];
for (const rel of requiredRefs) {
  const ok = fs.existsSync(path.join(ROOT, rel));
  if (!ok) failed = true;
  console.log(`${ok ? '[OK]  ' : '[FAIL]'} ${rel}`);
}

if (failed) {
  console.error('\nAgent setup verification FAILED.');
  process.exit(1);
}
console.log('\nAgent setup verification PASSED.');
