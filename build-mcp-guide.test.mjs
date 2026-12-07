// node --test pinsay-landing/docs/build-mcp-guide.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const script = join(here, 'build-mcp-guide.mjs');
const base = JSON.parse(readFileSync(join(here, 'mcp-clients.json'), 'utf8')).clients[0];
const PAGE = '<html><body>\n<!-- mcp-clients:start -->\n<!-- mcp-clients:end -->\n</body></html>\n';

function layout(patch, dashboard) {
  // root = <dir>/a/docs → targets <dir>/a/docs/mcp.html and <dir>/a/ar/docs/mcp.html
  const dir = mkdtempSync(join(tmpdir(), 'mcp-guide-'));
  const root = join(dir, 'a/docs');
  mkdirSync(root, { recursive: true });
  mkdirSync(join(dir, 'a/ar/docs'), { recursive: true });
  const en = join(root, 'mcp.html');
  const ar = join(dir, 'a/ar/docs/mcp.html');
  writeFileSync(en, PAGE);
  writeFileSync(ar, PAGE);
  const data = join(dir, 'clients.json');
  writeFileSync(data, JSON.stringify({ clients: [{ ...structuredClone(base), ...patch }] }));
  if (dashboard !== undefined) {
    const dashDir = join(dir, 'pinsay-dashboard/react/src/features/integrations');
    mkdirSync(dashDir, { recursive: true });
    writeFileSync(join(dashDir, 'mcpClients.ts'), dashboard);
  }
  const go = (extra = []) => spawnSync(process.execPath, [script, '--root', root, '--data', data, ...extra], { encoding: 'utf8' });
  return { en, ar, go };
}

test('attribute injection in id is rejected, nothing written', () => {
  const t = layout({ id: 'bad"><img src=x onerror=alert(1)>' });
  const r = t.go();
  assert.equal(r.status, 1, r.stderr);
  assert.match(r.stderr, /^mcp-guide: /m);
  assert.equal(readFileSync(t.en, 'utf8'), PAGE);
  assert.equal(readFileSync(t.ar, 'utf8'), PAGE);
});

test('javascript: vendorDocs is rejected, nothing written', () => {
  const t = layout({ vendorDocs: 'javascript:alert(1)' });
  const r = t.go();
  assert.equal(r.status, 1, r.stderr);
  assert.equal(readFileSync(t.en, 'utf8'), PAGE);
  assert.equal(readFileSync(t.ar, 'utf8'), PAGE);
});

test('bad tested.date is rejected', () => {
  const t = layout({ status: 'tested', tested: { date: '11/14/2026', version: '1' } });
  const r = t.go();
  assert.equal(r.status, 1, r.stderr);
  assert.match(r.stderr, /tested\.date/);
});

test('markup in text fields and snippets is escaped', () => {
  const t = layout({
    where: { en: '<script>x</script>', ar: '<script>x</script>' },
    snippet: '</code><script>alert(1)</script>',
  });
  const r = t.go();
  assert.equal(r.status, 0, r.stderr);
  for (const f of [t.en, t.ar]) {
    const out = readFileSync(f, 'utf8');
    assert.ok(out.includes('&lt;script&gt;'));
    assert.ok(!out.includes('<script>'));
  }
});

test('second run is unchanged and --check passes', () => {
  const t = layout({});
  assert.equal(t.go().status, 0);
  const second = t.go();
  assert.equal(second.status, 0);
  assert.match(second.stdout, /unchanged/);
  assert.doesNotMatch(second.stdout, /updated/);
  assert.equal(t.go(['--check']).status, 0);
});

test('dashboard name mismatch is rejected', () => {
  const t = layout({}, "export const MCP_CLIENTS = [\n  { id: 'claude-code', name: 'Claude', verified: true, where: 'terminal' },\n];\n");
  const r = t.go();
  assert.equal(r.status, 1, r.stderr);
  assert.match(r.stderr, /mcp-guide: name differs for claude-code/);
});
