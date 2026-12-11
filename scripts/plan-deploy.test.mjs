import test from 'node:test';
import assert from 'node:assert/strict';
import { planDeploy, classifyProductionFlag } from './plan-deploy.mjs';

const P = (o) => planDeploy(o);

test('push to main deploys production when production is enabled', () => {
  const r = P({ eventName: 'push', ref: 'refs/heads/main', productionLive: 'true' });
  assert.deepEqual([r.mode, r.deploy], ['production', true]);
});

test('staging tag reachable from astro-rebuild deploys staging', () => {
  const r = P({ eventName: 'push', ref: 'refs/tags/staging-1', reachableFromAstroRebuild: true });
  assert.deepEqual([r.mode, r.deploy], ['staging', true]);
  assert.equal(P({ eventName: 'push', ref: 'refs/tags/staging-42', reachableFromAstroRebuild: true }).mode, 'staging');
});

test('staging tag NOT reachable (or unknown reachability) is denied', () => {
  for (const reachable of [false, undefined, null, 'true', 1]) {
    const r = P({ eventName: 'push', ref: 'refs/tags/staging-1', reachableFromAstroRebuild: reachable });
    assert.deepEqual([r.mode, r.deploy], ['none', false], `reachable=${String(reachable)}`);
  }
});

test('malformed staging tags are denied', () => {
  for (const ref of [
    'refs/tags/staging-', 'refs/tags/staging-1a', 'refs/tags/staging-1-rc', 'refs/tags/Staging-1',
    'refs/tags/xstaging-1', 'refs/tags/staging-1/x', 'refs/tags/staging', 'refs/heads/staging-1',
    'refs/tags/legacy-next-vercel', 'refs/tags/v1.0.0',
  ]) {
    assert.equal(P({ eventName: 'push', ref, reachableFromAstroRebuild: true }).deploy, false, ref);
  }
});

test('ordinary branch pushes are CI only', () => {
  for (const ref of ['refs/heads/astro-rebuild', 'refs/heads/feature/x', 'refs/heads/main-old', 'refs/heads/xmain']) {
    assert.equal(P({ eventName: 'push', ref, reachableFromAstroRebuild: true }).deploy, false, ref);
  }
});

test('non-push events never deploy, even on main or a staging tag', () => {
  for (const eventName of ['pull_request', 'pull_request_target', 'workflow_dispatch', 'schedule', 'release', 'repository_dispatch', undefined, '']) {
    for (const ref of ['refs/heads/main', 'refs/tags/staging-1', 'refs/pull/1/merge']) {
      for (const productionLive of [undefined, 'true', 'false']) {
        assert.equal(P({ eventName, ref, reachableFromAstroRebuild: true, productionLive }).deploy, false, `${eventName} ${ref} ${productionLive}`);
      }
    }
  }
});

test('missing input is denied', () => {
  assert.equal(P().deploy, false);
  assert.equal(P({}).deploy, false);
  assert.equal(P({ eventName: 'push' }).deploy, false);
  assert.equal(P({ eventName: 'push', ref: '' }).deploy, false);
});

// ---- PRODUCTION_DEPLOY_ENABLED (productionLive) fail-closed value rules ----
const MAIN = { eventName: 'push', ref: 'refs/heads/main' };
const TAG = { eventName: 'push', ref: 'refs/tags/staging-1', reachableFromAstroRebuild: true };
const outcome = (r) => `${r.mode}/${r.deploy}`;

// value -> [classification, main outcome, staging-tag outcome]
const MATRIX = [
  ['unset (undefined)', undefined, 'off', 'none/false', 'staging/true'],
  ['empty string', '', 'off', 'none/false', 'staging/true'],
  ['"false"', 'false', 'off', 'none/false', 'staging/true'],
  ['"true"', 'true', 'live', 'production/true', 'none/false'],
  ['"TRUE"', 'TRUE', 'invalid', 'none/false', 'none/false'],
  ['"True"', 'True', 'invalid', 'none/false', 'none/false'],
  ['"FALSE"', 'FALSE', 'invalid', 'none/false', 'none/false'],
  ['"1"', '1', 'invalid', 'none/false', 'none/false'],
  ['"0"', '0', 'invalid', 'none/false', 'none/false'],
  ['"yes"', 'yes', 'invalid', 'none/false', 'none/false'],
  ['"no"', 'no', 'invalid', 'none/false', 'none/false'],
  ['"maybe"', 'maybe', 'invalid', 'none/false', 'none/false'],
  ['" true" (leading space)', ' true', 'invalid', 'none/false', 'none/false'],
  ['"true " (trailing space)', 'true ', 'invalid', 'none/false', 'none/false'],
  ['" true " (padded)', ' true ', 'invalid', 'none/false', 'none/false'],
  ['"true\n" (newline)', 'true\n', 'invalid', 'none/false', 'none/false'],
  ['" false " (padded)', ' false ', 'invalid', 'none/false', 'none/false'],
  ['" " (whitespace only)', ' ', 'invalid', 'none/false', 'none/false'],
  ['boolean true', true, 'invalid', 'none/false', 'none/false'],
  ['boolean false', false, 'invalid', 'none/false', 'none/false'],
  ['number 1', 1, 'invalid', 'none/false', 'none/false'],
  ['null', null, 'invalid', 'none/false', 'none/false'],
];
for (const [label, value, klass, main, staging] of MATRIX) {
  test(`productionLive ${label}: classified ${klass}; main -> ${main}; staging tag -> ${staging}`, () => {
    assert.equal(classifyProductionFlag(value), klass);
    assert.equal(outcome(P({ ...MAIN, productionLive: value })), main);
    assert.equal(outcome(P({ ...TAG, productionLive: value })), staging);
  });
}

test('exactly one value allows production and exactly three allow staging', () => {
  const values = MATRIX.map((m) => m[1]);
  assert.equal(values.filter((v) => P({ ...MAIN, productionLive: v }).deploy).length, 1);
  assert.equal(values.filter((v) => P({ ...TAG, productionLive: v }).deploy).length, 3);
  // and never both for the same value
  for (const v of values) {
    assert.ok(!(P({ ...MAIN, productionLive: v }).deploy && P({ ...TAG, productionLive: v }).deploy), String(v));
  }
});

test('production live: staging is denied even for a reachable, well-formed tag, and the reason says why', () => {
  const r = P({ ...TAG, productionLive: 'true' });
  assert.equal(r.deploy, false);
  assert.match(r.reason, /production is live/);
});

test('production enabled does not weaken the other staging rules or open other refs', () => {
  assert.equal(P({ eventName: 'push', ref: 'refs/heads/astro-rebuild', productionLive: 'true' }).deploy, false);
  assert.equal(P({ eventName: 'push', ref: 'refs/heads/xmain', productionLive: 'true' }).deploy, false);
  assert.equal(P({ eventName: 'push', ref: 'refs/tags/v1', productionLive: 'true' }).deploy, false);
  // unreachable staging tag stays denied while the flag is off
  assert.equal(P({ ...TAG, reachableFromAstroRebuild: false, productionLive: 'false' }).deploy, false);
});

test('denial reasons never echo the variable value', () => {
  for (const v of ['TRUE', ' true ', 'maybe-secret-looking-value']) {
    for (const r of [P({ ...MAIN, productionLive: v }), P({ ...TAG, productionLive: v })]) {
      assert.ok(!r.reason.includes(v.trim()) || v.trim() === '', `${v}: ${r.reason}`);
    }
  }
});
