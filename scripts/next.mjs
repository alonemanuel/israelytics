// Runs `next <args>` under a Node that Next.js actually supports.
//
// Next 14 requires Node >= 18.17. If `npm run dev` happens to be invoked by an
// older Node (a stale `nvm alias default`, an editor/tool with its own PATH),
// `next dev` dies with "You are using Node.js ..." before printing anything
// useful. This wrapper re-execs under a good Node when it finds one, instead of
// making every caller remember to `nvm use`.

import { spawn, spawnSync } from 'node:child_process';
import { existsSync, readdirSync } from 'node:fs';
import { homedir } from 'node:os';
import path from 'node:path';

const MIN = [18, 17, 0];
const NEXT_BIN = path.join(process.cwd(), 'node_modules', 'next', 'dist', 'bin', 'next');

/** "v20.17.0" | "20.17.0" -> [20, 17, 0] (missing parts become 0) */
function parse(version) {
  const parts = String(version).trim().replace(/^v/, '').split('.');
  return [0, 1, 2].map((i) => parseInt(parts[i], 10) || 0);
}

function gte(a, b) {
  for (let i = 0; i < 3; i++) {
    if (a[i] !== b[i]) return a[i] > b[i];
  }
  return true;
}

/** Node binaries worth trying, best (highest version) first. */
function candidates() {
  const found = [];

  const nvmRoot = path.join(process.env.NVM_DIR || path.join(homedir(), '.nvm'), 'versions', 'node');
  if (existsSync(nvmRoot)) {
    for (const dir of readdirSync(nvmRoot)) {
      const bin = path.join(nvmRoot, dir, 'bin', 'node');
      if (existsSync(bin)) found.push({ bin, version: parse(dir) });
    }
  }

  for (const bin of ['/opt/homebrew/bin/node', '/usr/local/bin/node']) {
    if (!existsSync(bin)) continue;
    const out = spawnSync(bin, ['--version'], { encoding: 'utf8' });
    if (out.status === 0) found.push({ bin, version: parse(out.stdout) });
  }

  return found.filter((c) => gte(c.version, MIN)).sort((a, b) => (gte(a.version, b.version) ? -1 : 1));
}

const args = process.argv.slice(2);
let nodeBin = process.execPath;

if (!gte(parse(process.versions.node), MIN)) {
  const better = candidates()[0];
  if (!better) {
    console.error(
      `\nNode ${process.versions.node} is too old for Next.js (needs >= ${MIN.join('.')}), ` +
        `and no newer Node was found on this machine.\n` +
        `Install one (e.g. \`nvm install 20\`) and try again.\n`,
    );
    process.exit(1);
  }
  nodeBin = better.bin;
  console.error(`[next.mjs] Node ${process.versions.node} is too old; using ${nodeBin} (v${better.version.join('.')})`);
}

const child = spawn(nodeBin, [NEXT_BIN, ...args], { stdio: 'inherit' });
child.on('exit', (code, signal) => {
  if (signal) process.kill(process.pid, signal);
  else process.exit(code ?? 0);
});
