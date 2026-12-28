import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { mkdtemp, readFile, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { describe, it } from 'node:test';
import { fileURLToPath } from 'node:url';

const cli = fileURLToPath(new URL('../bin/domaru-gate.mjs', import.meta.url));

function runCli(args, { input, cwd } = {}) {
  return new Promise((resolve, reject) => {
    const child = spawn(process.execPath, [cli, ...args], {
      cwd,
      stdio: ['pipe', 'pipe', 'pipe'],
    });
    let stdout = '';
    let stderr = '';
    child.stdout.on('data', (chunk) => {
      stdout += chunk;
    });
    child.stderr.on('data', (chunk) => {
      stderr += chunk;
    });
    child.on('error', reject);
    child.on('close', (code) => resolve({ code, stdout, stderr }));
    if (input != null) child.stdin.end(input);
    else child.stdin.end();
  });
}

const validEvidence = `### Claim
Ship the gate.

### Files changed
- src/evidence.mjs

### Checks
- unit tests: pass
`;

describe('domaru-gate CLI', () => {
  it('exits 0 for a valid evidence file', async () => {
    const dir = await mkdtemp(path.join(tmpdir(), 'domaru-gate-'));
    const file = path.join(dir, 'evidence.md');
    await writeFile(file, validEvidence);
    const result = await runCli(['check', file]);
    assert.equal(result.code, 0);
    assert.match(result.stdout, /Evidence format checked by domaru-gate/);
    assert.doesNotMatch(result.stdout, /Verified by Domaru/);
  });

  it('exits 1 and lists missing items from stdin', async () => {
    const result = await runCli(['check'], {
      input: `### Files changed
- src/evidence.mjs

### Checks
- unit tests: fail
`,
    });
    assert.equal(result.code, 1);
    assert.match(result.stderr, /Evidence format check refused/);
    assert.match(result.stderr, /Missing claim/);
    assert.match(result.stderr, /Check "unit tests" failed/);
    assert.doesNotMatch(result.stderr, /Verified by Domaru/);
  });

  it('writes the workflow on init and refuses to overwrite without --force', async () => {
    const dir = await mkdtemp(path.join(tmpdir(), 'domaru-gate-init-'));
    const first = await runCli(['init'], { cwd: dir });
    assert.equal(first.code, 0);
    const workflow = await readFile(path.join(dir, '.github/workflows/domaru-gate.yml'), 'utf8');
    assert.match(workflow, /zaeem-rafiq\/domaru@v0.1.0/);
    assert.match(workflow, /pull_request/);

    const second = await runCli(['init'], { cwd: dir });
    assert.equal(second.code, 1);
    assert.match(second.stderr, /already exists/);

    const forced = await runCli(['init', '--force'], { cwd: dir });
    assert.equal(forced.code, 0);
  });
});
