// Usage: node scripts/run-stage.mjs <staging|production> <command> [args...]
// Sets SITE_STAGE and a per-stage output dir, then runs the command.
import { spawn } from 'node:child_process';
const [stage, cmd, ...args] = process.argv.slice(2);
if (!['staging', 'production'].includes(stage) || !cmd) {
  console.error('usage: run-stage.mjs <staging|production> <command> [args...]');
  process.exit(2);
}
const child = spawn(cmd, args, {
  stdio: 'inherit',
  shell: true,
  env: { ...process.env, SITE_STAGE: stage, OUT_DIR: `build/${stage}` },
});
child.on('exit', (code) => process.exit(code ?? 1));
