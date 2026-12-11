import test from 'node:test';
import assert from 'node:assert/strict';
import { scanText, stripApprovedPhone, RULES } from './privacy-rules.mjs';
import { APPROVED_PHONE_LAST10 as L } from './approved-contact.mjs';
import { contact } from '../src/data/contact.mjs';

const national = '0' + L;                         // 0333...
const intl = '+92' + L;                           // +92333...
const spaced = `+92 ${L.slice(0, 3)} ${L.slice(3)}`;
const dashed = `0${L.slice(0, 3)}-${L.slice(3)}`;
const wrong = (s) => s.slice(0, -1) + String((Number(s.at(-1)) + 1) % 10); // one digit different
const clean = (t) => scanText(t);

// ---- sole approved phone exception (asserts use booleans so no number is ever printed) ----
test('the approved phone constant matches the site data', () => {
  assert.ok(contact.phoneHref.replace(/\D/g, '').endsWith(L));
  assert.ok(contact.phoneDisplay.replace(/\D/g, '').endsWith(L));
});

test('the approved number passes in every common format and inside markup', () => {
  for (const f of [national, intl, spaced, dashed, `0092${L}`, `92${L}`]) {
    assert.deepEqual(clean(`<p>Call ${f} today</p>`), [], 'format variant');
  }
  assert.deepEqual(clean(`<a href="tel:${intl}">${contact.phoneDisplay}</a>`), []);
});

test('any other phone number is still flagged', () => {
  for (const other of [wrong(national), wrong(intl), '+92 300 1234567', '03001234567', '+1 415 555 0132', '+44 20 7946 0958', '0300-1234567']) {
    assert.ok(clean(`<p>${other}</p>`).includes('phone number'), 'other number');
  }
});

test('the approved number does not shelter a second number next to it', () => {
  assert.ok(clean(`${spaced} / +92 300 1234567`).includes('phone number'));
  assert.ok(clean(`${intl}9`).includes('phone number'), 'appended digit');
  assert.ok(clean(`1${L}`).includes('phone number'), 'extra leading digit');
  assert.ok(clean(`${wrong(L)}${L}`).length > 0, 'doubled');
});

test('stripApprovedPhone removes only the approved number', () => {
  const out = stripApprovedPhone(`a ${spaced} b +1 415 555 0132 c`);
  assert.ok(!out.includes(L.slice(3)), 'approved removed');
  assert.ok(out.includes('415 555 0132'), 'other kept');
});

// ---- excluded legacy claims ----
test('every excluded legacy claim is flagged', () => {
  const claims = ['99.7% accuracy', '99.8% integrity', 'across 500K+ records', '500 K+ records', 'over 200+ test cases', '200+ test case', 'coverage of 95%', 'reduced by 95 %', '15 Postman requests', '15 Postman collections', 'unseen held-out set'];
  for (const c of claims) assert.ok(clean(`<p>${c}</p>`).length > 0, c);
});

test('legitimate figures on the page are not flagged', () => {
  const ok = ['56 golden questions', '24 + 12', '36 answerable', '14 access-control probes', '18 API requests', '77 pm.test blocks', 'As of commit b3af7d7, 2026-12-10.', 'Dec 2024 – present', '5+ years', '15+ roles', '#0f6b63', 'width:1280px', 'commit eb2a0c9, 2026-12-02'];
  for (const t of ok) assert.deepEqual(clean(`<p>${t}</p>`), [], t);
});

// ---- existing safeguards still hold ----
test('there is no confidential-names list: the scan takes only text, and the public TeamSolve product names are allowed', () => {
  assert.equal(scanText.length, 1, 'scanText takes the text and nothing else');
  assert.deepEqual(clean('Knowledge Twin and Twin Connect are TeamSolve products.'), []);
  assert.deepEqual(clean('<p>Testing the Knowledge Twin AI chat through Twin Connect integrations</p>'), []);
});

test('local paths and placeholder leaks are still flagged', () => {
  assert.ok(clean('D:\\\\portfolio-audit').includes('local filesystem path') || clean('C:\\Users\\x').includes('local filesystem path'));
  assert.ok(clean('TODO later').includes('staging/placeholder leak'));
});

test('no rule has been removed (guards against accidental deletion)', () => {
  const ruleNames = RULES.map((r) => r.name).join('|');
  for (const k of ['phone number', 'local filesystem path', '99.7', '500K+', '200+ test cases', '95%', '15 Postman', 'unseen', 'placeholder']) assert.ok(ruleNames.includes(k), k);
});

// ---- the single approved binary: the CV, by exact path and pinned hash ----
import { unexpectedBinaries } from './privacy-rules.mjs';
const PIN = { file: 'cv.pdf', sha256: 'a'.repeat(64) };
test('only the pinned CV may ship as a binary document', () => {
  assert.deepEqual(unexpectedBinaries([{ path: 'cv.pdf', sha256: PIN.sha256 }, { path: 'favicon.svg', sha256: 'x' }], PIN), []);
  assert.match(unexpectedBinaries([{ path: 'cv.pdf', sha256: 'b'.repeat(64) }], PIN).join(), /does not match the pinned CV/);
  assert.match(unexpectedBinaries([{ path: 'cv.pdf', sha256: PIN.sha256 }, { path: 'other.pdf', sha256: PIN.sha256 }], PIN).join(), /other\.pdf: unexpected/);
  assert.match(unexpectedBinaries([{ path: 'cv.pdf', sha256: PIN.sha256 }, { path: 'resume.docx', sha256: 'x' }], PIN).join(), /resume\.docx: unexpected/);
  assert.match(unexpectedBinaries([{ path: 'cv.pdf', sha256: PIN.sha256 }, { path: 'img/a.png', sha256: 'x' }], PIN).join(), /a\.png: unexpected/);
});
test('the pinned CV must be at the exact path and must be present', () => {
  assert.match(unexpectedBinaries([{ path: 'docs/cv.pdf', sha256: PIN.sha256 }], PIN).join(), /docs\/cv\.pdf: unexpected/);
  assert.match(unexpectedBinaries([], PIN).join(), /missing from the build/);
  assert.match(unexpectedBinaries([{ path: 'Saim-Abdul-Qudoos-Senior-QA-Engineer-CV.pdf', sha256: PIN.sha256 }], PIN).join(), /unexpected/);
});

test('only the exact FinTech Actions run permalink is exempt from the phone-number scan', () => {
  const run = 'https://github.com/saim-qa/fintech-transaction-qa/actions/runs/46875401162';
  const blocked = (s) => assert.ok(scanText(s, []).includes('phone number'), s);
  const allowed = (s) => assert.deepEqual(scanText(s, []), [], s);
  // allowed: the exact URL in an attribute, in prose, with trailing punctuation, a query string without digits, or a fragment
  allowed(`<a href="${run}" rel="noopener">Open run #14</a>`);
  allowed(`See ${run}.`);
  allowed(`(${run})`);
  allowed(`${run}?check_suite_focus=true#summary`);
  allowed(`${run} and ${run.replace('46875401162', '46721441282')}`);
  // blocked: a bare long number, alone or next to a valid permalink
  blocked('call 03451234567');
  blocked(`${run} and 46875401162`);
  // blocked: digits smuggled through a query string or fragment are still scanned
  blocked(`${run}?x=03331234567`);
  blocked(`${run}#03451234567`);
  // blocked: any other URL shape, repository, host, scheme or suffix
  blocked('https://github.com/saim-qa/other-repo/actions/runs/46875401162');
  blocked('https://github.com/other-owner/fintech-transaction-qa/actions/runs/46875401162');
  blocked('https://github.com/saim-qa/fintech-transaction-qa/actions/runs/46875401162/job/143440132784');
  blocked(`${run}/attempts/1`);
  blocked(`${run}/`);
  blocked('https://github.com/saim-qa/fintech-transaction-qa/pull/46875401162');
  blocked('http://github.com/saim-qa/fintech-transaction-qa/actions/runs/46875401162');
  blocked('https://www.github.com/saim-qa/fintech-transaction-qa/actions/runs/46875401162');
  blocked('https://example.com/saim-qa/fintech-transaction-qa/actions/runs/46875401162');
  blocked(`https://evil.example/?next=${run}`.replace('?next=', '/'));
  blocked(`evil.com/${run}`);
  blocked(`x${run}`);
  blocked(run.toUpperCase());
  // blocked: wrong id shapes (a different length, a leading zero, trailing glue)
  for (const id of ['4687540116', '468754011620', '46875401162345', '03451234567']) blocked(`https://github.com/saim-qa/fintech-transaction-qa/actions/runs/${id}`);
  blocked(`${run}12`);
});

// ---- the CLI itself needs no secret and no list ----
import { spawnSync } from 'node:child_process';
import { mkdtempSync, copyFileSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
test('check-privacy.mjs runs with no CONFIDENTIAL_NAMES and no list, passes a clean build and still fails a bad one', () => {
  const dir = mkdtempSync(join(tmpdir(), 'privacy-'));
  try {
    copyFileSync(new URL('../static/cv.pdf', import.meta.url), join(dir, 'cv.pdf'));
    writeFileSync(join(dir, 'index.html'), '<p>Knowledge Twin and Twin Connect</p>');
    const env = { ...process.env }; delete env.CONFIDENTIAL_NAMES;
    const run = () => spawnSync(process.execPath, [new URL('./check-privacy.mjs', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1'), '--dir', dir], { env, encoding: 'utf8' });
    const ok = run();
    assert.equal(ok.status, 0, ok.stdout + ok.stderr);
    assert.match(ok.stdout, /PASS privacy/);
    assert.ok(!/confidential|names-file|CONFIDENTIAL_NAMES/i.test(ok.stdout + ok.stderr));
    writeFileSync(join(dir, 'bad.html'), '<p>TODO C:\\Users\\someone</p>');
    const bad = run();
    assert.notEqual(bad.status, 0, 'a local path and a placeholder still fail the check');
  } finally { rmSync(dir, { recursive: true, force: true }); }
});
