// Three guardrails that need no build: layer boundaries, pinned thresholds, protected files.
// Usage: node scripts/guardrails-check.mjs [root] [--update-thresholds]
import { readFileSync, readdirSync, writeFileSync, existsSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { join, relative, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

// UI and state may not do their own I/O. Entries here are old debt: remove them, never add.
const IO_BASELINE = new Set(['src/store/useStore.ts:idb-keyval']);
const UI_DIRS = ['src/components', 'src/pages', 'src/store', 'src/lib'];
const IO_PATTERNS = { axios: /from ['"]axios['"]/, 'idb-keyval': /from ['"]idb-keyval['"]/, fetch: /(^|[^.\w])fetch\(/ };

// C# projects may only reference inward.
const ALLOWED_REFS = { Domain: [], Application: ['Domain'], Infrastructure: ['Domain', 'Application'], Api: ['Domain', 'Application', 'Infrastructure'] };

const PROTECTED = /^(guardrails\/|scripts\/(guardrails-check|wiki_lint)|\.github\/(workflows\/guardrails\.yml|CODEOWNERS)|AGENTS\.md|src\/lib\/guardrails\.cases\.test\.ts)/;

const walk = (dir) => (!existsSync(dir) ? [] : readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
  ['node_modules', 'bin', 'obj'].includes(e.name) ? [] : e.isDirectory() ? walk(join(dir, e.name)) : [join(dir, e.name)]));
const rel = (root, f) => relative(root, f).replaceAll('\\', '/');

export function layerErrors(root) {
  const errors = [];
  for (const file of UI_DIRS.flatMap((d) => walk(join(root, d)))) {
    if (!/\.tsx?$/.test(file) || /\.test\.tsx?$/.test(file)) continue;
    const text = readFileSync(file, 'utf8');
    for (const [name, pattern] of Object.entries(IO_PATTERNS)) {
      const key = `${rel(root, file)}:${name}`;
      if (pattern.test(text) && !IO_BASELINE.has(key)) errors.push(`LAYER ${key}: move I/O into src/services`);
    }
  }
  for (const file of walk(join(root, 'backend-csharp/src')).filter((f) => f.endsWith('.csproj'))) {
    const layer = file.match(/\.(Domain|Application|Infrastructure|Api)\.csproj$/)?.[1];
    if (!layer) continue;
    const text = readFileSync(file, 'utf8');
    for (const [, ref] of text.matchAll(/ProjectReference Include="[^"]*\.(\w+)\.csproj"/g)) {
      if (!ALLOWED_REFS[layer].includes(ref)) errors.push(`LAYER ${rel(root, file)}: ${layer} must not reference ${ref}`);
    }
    if (layer === 'Domain' && text.includes('<PackageReference')) errors.push(`LAYER ${rel(root, file)}: Domain takes no packages`);
  }
  return errors;
}

export function thresholdSnapshot(root, source) {
  const text = readFileSync(join(root, source), 'utf8').replaceAll('\r\n', '\n');
  const lines = text.split('\n')
    .filter((l) => /THRESHOLDS|FLOOR|RATE|PACE_|warn:|block:|female:|male:|cut:|bulk:/.test(l) && /\d/.test(l) && !/^\s*\/\//.test(l))
    .map((l) => l.replace(/\/\/.*$/, '').trim());
  return { source, proposedTags: (text.match(/Proposed:?/g) ?? []).length, lines };
}

export function thresholdErrors(root) {
  const pinned = JSON.parse(readFileSync(join(root, 'guardrails/thresholds.json'), 'utf8'));
  const now = thresholdSnapshot(root, pinned.source);
  const errors = [];
  if (JSON.stringify(now.lines) !== JSON.stringify(pinned.lines)) errors.push(`THRESHOLD ${pinned.source} differs from guardrails/thresholds.json. Numbers change only with an ADR.`);
  if (now.proposedTags < pinned.proposedTags) errors.push(`THRESHOLD a "Proposed" tag was removed from ${pinned.source}. That needs a decision record.`);
  return errors;
}

// A change to a guardrail must arrive with a new ADR in the same diff.
export function protectedErrors(changes) {
  const touched = changes.filter(([status, path]) => PROTECTED.test(path) && status !== 'A').map(([, path]) => path);
  const hasAdr = changes.some(([status, path]) => status === 'A' && /^docs\/adr\/\d{4}-.+\.md$/.test(path));
  return touched.length && !hasAdr ? [`PROTECTED ${touched.join(', ')} changed without a new docs/adr/NNNN-*.md`] : [];
}

function main() {
  const args = process.argv.slice(2);
  const root = resolve(args.find((a) => !a.startsWith('--')) ?? '.');
  if (args.includes('--update-thresholds')) {
    const file = join(root, 'guardrails/thresholds.json');
    writeFileSync(file, JSON.stringify(thresholdSnapshot(root, JSON.parse(readFileSync(file, 'utf8')).source), null, 2) + '\n');
    return 0;
  }
  const errors = [...layerErrors(root), ...thresholdErrors(root)];
  const base = process.env.WIKI_BASE || 'HEAD';
  const diff = execFileSync('git', ['diff', '--name-status', '--no-renames', base], { cwd: root, encoding: 'utf8' });
  errors.push(...protectedErrors(diff.split('\n').filter(Boolean).map((l) => l.split('\t'))));
  for (const e of errors) console.log(e);
  console.log(errors.length ? `guardrails-check: ${errors.length} issue(s)` : 'guardrails-check: PASS');
  return errors.length ? 1 : 0;
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) process.exit(main());
