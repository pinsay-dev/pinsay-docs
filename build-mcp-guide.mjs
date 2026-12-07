#!/usr/bin/env node
// Writes the per-tool MCP setup block into the guide pages from mcp-clients.json, and checks that the
// dashboard's client list (mcpClients.ts) agrees with it (same ids, same order, same names, same tested status).
//
//   node pinsay-landing/docs/build-mcp-guide.mjs [--check] [--root <dir>] [--data <file>]
//
// The block sits between <!-- mcp-clients:start --> and <!-- mcp-clients:end --> in mcp.html and
// ../ar/docs/mcp.html. --check reports what would change and exits 1 if anything would, for CI.
// --root <dir> resolves the targets and the dashboard path from <dir> instead of this folder (for tests).
// --data <file> reads the client list from <file> instead of mcp-clients.json next to this script (for tests).
// Input validation runs before anything is written; an invalid input writes no file and exits 1.
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const cursorLink = (url) => 'cursor://anysphere.cursor-deeplink/mcp/install?name=pinsay&config=' +
  encodeURIComponent(Buffer.from(JSON.stringify({ url })).toString('base64'));
const vscodeLink = (url) => 'vscode:mcp/install?' + encodeURIComponent(JSON.stringify({ name: 'pinsay', type: 'http', url }));

const here = dirname(fileURLToPath(import.meta.url));
const args = process.argv.slice(2);
const checkOnly = args.includes('--check');
const rootIdx = args.indexOf('--root');
const root = rootIdx >= 0 ? resolve(args[rootIdx + 1]) : here;
const dataIdx = args.indexOf('--data');
const dataPath = dataIdx >= 0 ? resolve(args[dataIdx + 1]) : join(here, 'mcp-clients.json');

const MCP_URL = 'https://app.pinsay.dev/mcp';
const TARGETS = [{ file: 'mcp.html', lang: 'en' }, { file: '../ar/docs/mcp.html', lang: 'ar' }];
const START = '<!-- mcp-clients:start -->';
const END = '<!-- mcp-clients:end -->';

const L = {
  en: { pick: 'Choose your tool', where: 'Where', prereq: 'Before you start', signIn: 'Sign in', verify: 'Check it works',
        disconnect: 'Disconnect', key: 'Use an API key instead', docs: 'Vendor instructions', tested: 'Tested',
        untested: 'Not tested yet', blocked: 'Blocked', chat: 'Chat only', addCursor: 'Add to Cursor',
        addVscode: 'Install in VS Code', apps: 'Then remove PinSay in Profile → Connected apps.',
        keyHint: 'Create a key with read and apply permissions in Profile → API keys. Keep it out of git.' },
  ar: { pick: 'اختر أداتك', where: 'أين', prereq: 'قبل أن تبدأ', signIn: 'تسجيل الدخول', verify: 'تحقّق من الاتصال',
        disconnect: 'قطع الاتصال', key: 'استخدم مفتاح API بدلًا من ذلك', docs: 'تعليمات الأداة', tested: 'تم اختباره',
        untested: 'لم يُختبر بعد', blocked: 'متوقف', chat: 'للمحادثة فقط', addCursor: 'أضِف إلى Cursor',
        addVscode: 'ثبّت في VS Code', apps: 'ثم أزل PinSay من الملف الشخصي ← التطبيقات المتصلة.',
        keyHint: 'أنشئ مفتاحًا بصلاحيتي القراءة والتطبيق من الملف الشخصي ← مفاتيح API، ولا تضعه في git.' },
};

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const text = (s) => esc(s).replace(/`([^`]+)`/g, '<code dir="ltr">$1</code>');
const code = (s) => esc(s.replaceAll('{{URL}}', MCP_URL));

const attr = esc;
const errors = [];
const err = (m) => errors.push(`mcp-guide: ${m}`);

const data = JSON.parse(readFileSync(dataPath, 'utf8'));
const clients = data.clients;

function validate() {
  const seen = new Set();
  const required = ['id', 'name', 'surface', 'status', 'vendorDocs', 'where', 'prereq', 'snippet', 'snippetLang',
    'signIn', 'verify', 'disconnect', 'codeApply'];
  const bilingual = ['where', 'prereq', 'signIn', 'verify', 'disconnect'];
  for (const c of clients) {
    const id = c.id ?? '(no id)';
    if (seen.has(c.id)) err(`duplicate id ${id}`);
    seen.add(c.id);
    if (typeof c.id !== 'string' || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(c.id)) err(`${id}: id must be lowercase kebab-case`);
    try { if (new URL(c.vendorDocs).protocol !== 'https:') err(`${id}: vendorDocs must be an https URL`); }
    catch { err(`${id}: vendorDocs is not a valid URL`); }
    if (c.tested?.date !== undefined && !/^\d{4}-\d{2}-\d{2}$/.test(String(c.tested.date))) err(`${id}: tested.date must be YYYY-MM-DD`);
    for (const k of required) if (c[k] === undefined || c[k] === null) err(`${id}: missing ${k}`);
    if (!['tested', 'untested', 'blocked'].includes(c.status)) err(`${id}: bad status ${c.status}`);
    if ((c.status === 'tested') !== (c.tested != null)) err(`${id}: tested must be set iff status is tested`);
    if ((c.status === 'blocked') !== (c.blockedReason != null)) err(`${id}: blockedReason must be set iff status is blocked`);
    const fields = [...bilingual];
    if (c.note != null) fields.push('note');
    if (c.blockedReason != null) fields.push('blockedReason');
    for (const k of fields) {
      for (const lang of ['en', 'ar']) {
        if (typeof c[k]?.[lang] !== 'string' || !c[k][lang].trim()) err(`${id}: ${k}.${lang} must be a non-empty string`);
      }
    }
  }
}

function badge(c, l, lang) {
  let b;
  if (c.status === 'tested') b = `${l.tested} ${c.tested.date} · ${c.tested.version}`;
  else if (c.status === 'untested') b = l.untested;
  else b = `${l.blocked}: ${c.blockedReason[lang]}`;
  let out = `<span class="badge">${esc(b)}</span>`;
  if (c.codeApply === false) out += ` <span class="badge">${l.chat}</span>`;
  return out;
}

function block(lang) {
  const l = L[lang];
  const o = [];
  o.push(`  <nav class="tool-picker" aria-label="${l.pick}"><ul>`);
  for (const c of clients) o.push(`    <li><a href="#client-${attr(c.id)}">${esc(c.name)}</a></li>`);
  o.push('  </ul></nav>');
  for (const c of clients) {
    o.push(`  <section class="mcp-client" id="client-${attr(c.id)}" data-client="${attr(c.id)}" data-status="${attr(c.status)}">`);
    o.push(`    <h3>${esc(c.name)} ${badge(c, l, lang)}</h3>`);
    o.push(`    <p><strong>${l.where}:</strong> ${text(c.where[lang])}</p>`);
    o.push(`    <p><strong>${l.prereq}:</strong> ${text(c.prereq[lang])}</p>`);
    o.push(`    <pre dir="ltr"><code>${code(c.snippet)}</code></pre>`);
    if (c.installLink) {
      const href = c.installLink === 'cursor' ? cursorLink(MCP_URL) : vscodeLink(MCP_URL);
      const label = c.installLink === 'cursor' ? l.addCursor : l.addVscode;
      o.push(`    <p class="install-links"><a class="btn" href="${esc(href)}">${label}</a></p>`);
    }
    o.push(`    <p><strong>${l.signIn}:</strong> ${text(c.signIn[lang])}</p>`);
    o.push(`    <p><strong>${l.verify}:</strong> ${text(c.verify[lang])}</p>`);
    o.push(`    <p><strong>${l.disconnect}:</strong> ${text(c.disconnect[lang])} ${l.apps}</p>`);
    if (c.note) o.push(`    <p class="note">${text(c.note[lang])}</p>`);
    if (c.keySnippet) {
      o.push(`    <details><summary>${l.key}</summary><p>${l.keyHint}</p><pre dir="ltr"><code>${code(c.keySnippet)}</code></pre></details>`);
    }
    o.push(`    <p><a href="${esc(c.vendorDocs)}" rel="noopener">${l.docs}</a></p>`);
    o.push('  </section>');
  }
  return o.join('\n');
}

function checkDashboard() {
  const path = join(root, '../../pinsay-dashboard/react/src/features/integrations/mcpClients.ts');
  if (!existsSync(path)) { console.log('skip dashboard check (not found)'); return; }
  const src = readFileSync(path, 'utf8');
  const dash = [...src.matchAll(/\{\s*id:\s*'([^']+)',[^]*?name:\s*'([^']+)'[^]*?verified:\s*(true|false)/g)].map((m) => ({ id: m[1], name: m[2], verified: m[3] === 'true' }));
  const jsonIds = clients.map((c) => c.id);
  const dashIds = dash.map((d) => d.id);
  for (const id of jsonIds) if (!dashIds.includes(id)) err(`${id} is in mcp-clients.json but not in the dashboard`);
  for (const id of dashIds) if (!jsonIds.includes(id)) err(`${id} is in the dashboard but not in mcp-clients.json`);
  const common = (ids, other) => ids.filter((i) => other.includes(i));
  if (common(jsonIds, dashIds).join() !== common(dashIds, jsonIds).join()) err('client order differs between mcp-clients.json and the dashboard');
  for (const d of dash) {
    const c = clients.find((x) => x.id === d.id);
    if (c && d.verified !== (c.status === 'tested')) err(`${d.id}: dashboard verified=${d.verified} but JSON status=${c.status}`);
    if (c && d.name !== c.name) err(`name differs for ${d.id}`);
  }
}

validate();
if (errors.length) { for (const e of errors) console.error(e); process.exit(1); }

checkDashboard();

for (const t of TARGETS) {
  const path = join(root, t.file);
  if (!existsSync(path)) { console.log(`skip ${t.file} (not found)`); continue; }
  const html = readFileSync(path, 'utf8');
  const a = html.indexOf(START);
  const b = html.indexOf(END);
  if (a < 0 || b < 0 || b < a) { err(`${t.file} has no ${START} / ${END} markers`); continue; }
  const next = html.slice(0, a + START.length) + '\n' + block(t.lang) + '\n' + html.slice(b);
  const changed = next !== html;
  if (checkOnly) { if (changed) { console.log(`would update ${t.file}`); errors.push(`mcp-guide: ${t.file} is out of date`); } continue; }
  if (changed) writeFileSync(path, next);
  console.log(`${changed ? 'updated' : 'unchanged'} ${path}`);
}

if (errors.length) { for (const e of errors) console.error(e); process.exit(1); }
