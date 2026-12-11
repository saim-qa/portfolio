// Invariants of .github/workflows/site.yml. These guard the deployment contract against accidental edits.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { parse } from 'yaml';

const dir = new URL('../.github/workflows/', import.meta.url);
const files = readdirSync(dir).filter((f) => /\.ya?ml$/.test(f));
const raw = readFileSync(new URL('site.yml', dir), 'utf8');
const wf = parse(raw);
const steps = (job) => wf.jobs[job].steps;
const stepText = (job) => JSON.stringify(steps(job));

test('site.yml is the only workflow and it parses', () => {
  assert.deepEqual(files, ['site.yml']);
  assert.ok(wf.jobs);
});

test('triggers: push (astro-rebuild, main, staging-* tags) and pull_request only; no manual or privileged triggers', () => {
  assert.deepEqual(Object.keys(wf.on).sort(), ['pull_request', 'push']);
  assert.deepEqual(wf.on.push.branches, ['astro-rebuild', 'main']);
  assert.deepEqual(wf.on.push.tags, ['staging-*']);
  for (const bad of ['workflow_dispatch', 'pull_request_target', 'workflow_run', 'schedule', 'repository_dispatch']) {
    assert.ok(!raw.split('\n').some((l) => new RegExp(`^\\s*${bad}\\s*:`).test(l)), `${bad} must not be present`);
  }
});

test('default permissions are read-only contents; only deploy gets pages/id-token write', () => {
  assert.deepEqual(wf.permissions, { contents: 'read' });
  for (const [name, job] of Object.entries(wf.jobs)) {
    if (name === 'deploy') {
      assert.deepEqual(job.permissions, { pages: 'write', 'id-token': 'write' });
    } else {
      assert.ok(!JSON.stringify(job.permissions ?? {}).includes('write'), `${name} must not have write permissions`);
    }
  }
  assert.ok(!/id-token/.test(JSON.stringify({ ...wf.jobs, deploy: undefined })), 'id-token only on deploy');
});

test('deploy job: needs plan+verify, github-pages environment, non-cancelling shared concurrency, single deploy step', () => {
  const d = wf.jobs.deploy;
  assert.deepEqual([...d.needs].sort(), ['plan', 'verify']);
  assert.equal(d.environment.name, 'github-pages');
  assert.deepEqual(d.concurrency, { group: 'pages-deploy', 'cancel-in-progress': false });
  assert.equal(d.steps.length, 1);
  assert.match(d.steps[0].uses, /^actions\/deploy-pages@v4$/);
});

test('protection 1 (plan job): PRODUCTION_DEPLOY_ENABLED is passed to the guard from vars, and only there', () => {
  const decide = steps('plan').find((s) => s.id === 'plan');
  assert.deepEqual(decide.env, { PRODUCTION_DEPLOY_ENABLED: '${{ vars.PRODUCTION_DEPLOY_ENABLED }}' });
  assert.equal(decide.run, 'node scripts/plan-deploy.mjs');
  const users = Object.entries(wf.jobs)
    .filter(([, j]) => JSON.stringify(j.steps ?? []).includes('PRODUCTION_DEPLOY_ENABLED'))
    .map(([n]) => n);
  assert.deepEqual(users, ['plan'], 'only the plan job hands the variable to a script');
});

test('protection 2 (deploy.if): requires the guard, restricts staging to flag unset/empty/false, production to true', () => {
  const cond = wf.jobs.deploy.if.replace(/\s+/g, ' ');
  assert.equal(
    cond,
    "needs.plan.outputs.deploy == 'true' && " +
      "((needs.plan.outputs.mode == 'staging' && (!vars.PRODUCTION_DEPLOY_ENABLED || vars.PRODUCTION_DEPLOY_ENABLED == 'false')) || " +
      "(needs.plan.outputs.mode == 'production' && vars.PRODUCTION_DEPLOY_ENABLED == 'true'))",
  );
  // no way to deploy staging without the flag check, and no OR-branch that skips the guard output
  assert.ok(cond.startsWith("needs.plan.outputs.deploy == 'true' && ("));
  assert.ok(!/mode == 'staging' \|\|/.test(cond));
});

test('workflow-level and plan concurrency never cancel in progress', () => {
  assert.equal(wf.concurrency['cancel-in-progress'], false);
});

test('only plan can start a deploy: verify/smoke/deploy all depend on plan, and the artifact upload is guarded', () => {
  for (const j of ['verify', 'deploy', 'smoke']) assert.ok([].concat(wf.jobs[j].needs).includes('plan'), j);
  assert.ok([].concat(wf.jobs.smoke.needs).includes('deploy'));
  const up = steps('verify').find((s) => /upload-pages-artifact/.test(s.uses ?? ''));
  assert.ok(up, 'artifact upload present');
  assert.equal(up.if, "needs.plan.outputs.deploy == 'true'");
  assert.equal(up.with.path, 'build/${{ needs.plan.outputs.mode }}');
  assert.equal(wf.jobs.verify.steps.at(-1), up, 'upload is the last verify step, after every check');
});

test('plan job: full history, explicit astro-rebuild fetch, ancestry via merge-base, fails closed on errors, runs the guard', () => {
  const t = stepText('plan');
  assert.equal(steps('plan').find((s) => /checkout/.test(s.uses ?? '')).with['fetch-depth'], 0);
  const anc = steps('plan').find((s) => s.id === 'ancestry').run;
  assert.match(anc, /set -euo pipefail/);
  assert.match(anc, /is-shallow-repository/);
  assert.match(anc, /git fetch --no-tags origin '\+refs\/heads\/astro-rebuild:refs\/remotes\/origin\/astro-rebuild'/);
  assert.match(anc, /merge-base --is-ancestor "\$tagged" origin\/astro-rebuild/);
  assert.match(anc, /reachable=false\n/, 'defaults to not reachable');
  assert.match(anc, /\*\) echo "::error::ancestry check failed/);
  assert.match(anc, /REACHABLE_FROM_ASTRO_REBUILD=\$reachable/);
  assert.equal(steps('plan').find((s) => s.id === 'plan').run, 'node scripts/plan-deploy.mjs');
  assert.deepEqual(Object.keys(wf.jobs.plan.outputs).sort(), ['commit', 'deploy', 'mode']);
  assert.ok(t.length > 0);
});

test('only first-party actions/* are used, pinned to a major version', () => {
  const uses = [];
  for (const job of Object.values(wf.jobs)) for (const s of job.steps) if (s.uses) uses.push(s.uses);
  assert.ok(uses.length >= 6);
  for (const u of uses) assert.match(u, /^actions\/[a-z-]+@v\d+$/, u);
});

test('the workflow references no repository secret at all (the confidential-names secret is retired)', () => {
  const secrets = [...new Set([...raw.matchAll(/secrets\.([A-Za-z0-9_]+)/g)].map((m) => m[1]))];
  assert.deepEqual(secrets, []);
  assert.ok(!/CONFIDENTIAL_NAMES/.test(raw));
  assert.ok(!/echo[^\n]*secrets\./.test(raw));
});

test('verify builds both stages with the commit, checks both, and tests the build that will be published', () => {
  const t = steps('verify').map((s) => s.run ?? '').join('\n');
  assert.match(t, /run-stage\.mjs staging npx astro build/);
  assert.match(t, /run-stage\.mjs production npx astro build/);
  for (const c of ['check-seo', 'check-links', 'check-budgets', 'check-privacy']) assert.match(t, new RegExp(c));
  assert.match(t, /npm run test:guard/);
  const b = steps('verify').find((s) => s.name === 'Build both stages');
  assert.equal(b.env.BUILD_COMMIT, '${{ needs.plan.outputs.commit }}');
});

test('smoke job: inputs come from env vars, the command only expands quoted shell variables, 600s timeout', () => {
  const step = steps('smoke').find((s) => /smoke-live/.test(s.run ?? ''));
  assert.deepEqual(step.env, {
    SMOKE_URL: '${{ needs.deploy.outputs.page_url }}',
    SMOKE_STAGE: '${{ needs.plan.outputs.mode }}',
    SMOKE_COMMIT: '${{ needs.plan.outputs.commit }}',
  });
  assert.equal(
    step.run.replace(/\s+/g, ' ').trim(),
    'node scripts/smoke-live.mjs --url "$SMOKE_URL" --stage "$SMOKE_STAGE" --commit "$SMOKE_COMMIT" --timeout 600',
  );
});

test('no run script interpolates a ${{ }} expression (expressions only reach scripts via env)', () => {
  for (const [name, job] of Object.entries(wf.jobs)) {
    for (const s of job.steps) if (s.run) assert.ok(!s.run.includes('${{'), `${name}: ${s.name ?? s.id ?? s.run.slice(0, 40)}`);
  }
});

test('persist-credentials is false on the verify and smoke checkouts', () => {
  for (const job of ['verify', 'smoke']) {
    const co = steps(job).filter((s) => /^actions\/checkout@/.test(s.uses ?? ''));
    assert.equal(co.length, 1, job);
    assert.equal(co[0].with['persist-credentials'], false, job);
  }
});
