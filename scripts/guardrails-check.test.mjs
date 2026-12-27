// Proves each guardrail goes red. Run: node --test scripts/
import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { layerErrors, thresholdErrors, thresholdSnapshot, protectedErrors } from './guardrails-check.mjs';

function fixture(t, files) {
  const root = mkdtempSync('guardrail-fixture-');
  t.after(() => rmSync(root, { recursive: true, force: true }));
  for (const [path, body] of Object.entries(files)) {
    mkdirSync(dirname(join(root, path)), { recursive: true });
    writeFileSync(join(root, path), body);
  }
  return root;
}

test('UI code doing its own I/O fails', (t) => {
  const root = fixture(t, { 'src/pages/Bad.tsx': "import axios from 'axios';\nfetch('/x');\n" });
  assert.equal(layerErrors(root).length, 2);
});

test('Domain referencing Infrastructure fails', (t) => {
  const root = fixture(t, { 'backend-csharp/src/A.Domain/A.Domain.csproj': '<ProjectReference Include="..\\A.Infrastructure.csproj" />' });
  assert.match(layerErrors(root)[0], /Domain must not reference Infrastructure/);
});

test('changed threshold or dropped Proposed tag fails', (t) => {
  const root = fixture(t, { 'g.ts': 'const FLOOR = 1200; // Proposed\n' });
  mkdirSync(join(root, 'guardrails'));
  writeFileSync(join(root, 'guardrails/thresholds.json'), JSON.stringify(thresholdSnapshot(root, 'g.ts')));
  assert.deepEqual(thresholdErrors(root), []);
  writeFileSync(join(root, 'g.ts'), 'const FLOOR = 900;\n');
  assert.equal(thresholdErrors(root).length, 2);
});

test('editing a guardrail needs a new ADR', () => {
  assert.equal(protectedErrors([['M', 'AGENTS.md']]).length, 1);
  assert.equal(protectedErrors([['D', 'scripts/wiki_lint.py'], ['M', 'docs/adr/0001-x.md']]).length, 1);
  assert.deepEqual(protectedErrors([['M', 'AGENTS.md'], ['A', 'docs/adr/0002-y.md']]), []);
});
