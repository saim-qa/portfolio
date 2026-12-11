// Deploy guard: deny by default.
// Pure decision function + a thin CLI that reads the GitHub Actions environment.
//   production : push to refs/heads/main, and productionLive is exactly "true"
//   staging    : push of tag staging-<digits> whose commit is reachable from astro-rebuild,
//                and productionLive is unset, empty or exactly "false"
//   none       : everything else (pull requests, ordinary pushes, manual dispatch, unknown events)
//
// productionLive is the value of the repository variable PRODUCTION_DEPLOY_ENABLED. It is compared
// exactly (case-sensitive, no trimming). Any other value ("TRUE", "1", "yes", " true ", ...) is
// treated as misconfiguration and denies BOTH staging and production.
//
// NOTE: the ancestry check is an accident-prevention safeguard, not an access-control boundary.
// A tag run uses the workflow and scripts from the tagged commit, so someone with write access
// can bypass it. See README, "Deployment model".
import { appendFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

export const STAGING_TAG = /^refs\/tags\/staging-[0-9]+$/;

// 'live' | 'off' | 'invalid'
export function classifyProductionFlag(value) {
  if (value === 'true') return 'live';
  if (value === undefined || value === '' || value === 'false') return 'off';
  return 'invalid';
}

export function planDeploy({ eventName, ref, reachableFromAstroRebuild, productionLive } = {}) {
  const deny = (reason) => ({ mode: 'none', deploy: false, reason });
  if (eventName !== 'push') return deny(`event "${eventName}" is CI only`);
  if (typeof ref !== 'string' || ref === '') return deny('missing ref');
  const flag = classifyProductionFlag(productionLive);
  if (ref === 'refs/heads/main') {
    if (flag === 'live') return { mode: 'production', deploy: true, reason: 'push to main with production enabled' };
    if (flag === 'invalid') return deny('PRODUCTION_DEPLOY_ENABLED has an unrecognised value; production denied');
    return deny('push to main, but production is not enabled');
  }
  if (STAGING_TAG.test(ref)) {
    if (flag === 'live') return deny('production is live; staging deployment denied');
    if (flag === 'invalid') return deny('PRODUCTION_DEPLOY_ENABLED has an unrecognised value; staging denied');
    if (reachableFromAstroRebuild === true) {
      return { mode: 'staging', deploy: true, reason: 'staging tag on a commit reachable from astro-rebuild' };
    }
    return deny('staging tag commit is not reachable from astro-rebuild');
  }
  return deny(`ref "${ref}" is CI only`);
}

function main() {
  const result = planDeploy({
    eventName: process.env.GITHUB_EVENT_NAME,
    ref: process.env.GITHUB_REF,
    reachableFromAstroRebuild: process.env.REACHABLE_FROM_ASTRO_REBUILD === 'true',
    productionLive: process.env.PRODUCTION_DEPLOY_ENABLED,
  });
  console.log(JSON.stringify(result));
  if (process.env.GITHUB_OUTPUT) {
    appendFileSync(process.env.GITHUB_OUTPUT, `mode=${result.mode}\ndeploy=${result.deploy}\n`);
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) main();
