import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { COMMENT_FOOTER, COMMENT_MARKER } from '../src/constants.mjs';
import { renderComment } from '../src/comment.mjs';
import { evaluateEvidence } from '../src/evidence.mjs';

const validEvidence = `
## Domaru Evidence

### Claim
Add Domaru Gate so pull requests must include structured evidence.

### Files changed
- action.yml
- bin/domaru-gate.mjs
- src/evidence.mjs

### Checks
- unit tests: pass
- action metadata: pass
`;

describe('evaluateEvidence', () => {
  it('passes a valid evidence block', () => {
    const result = evaluateEvidence(validEvidence);
    assert.equal(result.ok, true);
    assert.deepEqual(result.problems, []);
    assert.equal(result.evidence.claim, 'Add Domaru Gate so pull requests must include structured evidence.');
    assert.deepEqual(result.evidence.files, ['action.yml', 'bin/domaru-gate.mjs', 'src/evidence.mjs']);
    assert.equal(result.evidence.checks.length, 2);
    assert.equal(result.evidence.checks[0].status, 'pass');
  });

  it('refuses a missing claim', () => {
    const result = evaluateEvidence(`
### Files changed
- src/evidence.mjs

### Checks
- unit tests: pass
`);
    assert.equal(result.ok, false);
    assert.ok(result.problems.includes('Missing claim'));
  });

  it('refuses missing files', () => {
    const result = evaluateEvidence(`
### Claim
Ship the gate.

### Files changed

### Checks
- unit tests: pass
`);
    assert.equal(result.ok, false);
    assert.ok(result.problems.includes('Missing files changed (need a non-empty list)'));
  });

  it('refuses a failed check', () => {
    const result = evaluateEvidence(`
### Claim
Ship the gate.

### Files changed
- src/evidence.mjs

### Checks
- unit tests: fail
`);
    assert.equal(result.ok, false);
    assert.ok(result.problems.includes('Check "unit tests" failed'));
  });

  it('refuses a not-run check', () => {
    const result = evaluateEvidence(`
### Claim
Ship the gate.

### Files changed
- src/evidence.mjs

### Checks
- unit tests: pass
- e2e: not-run
`);
    assert.equal(result.ok, false);
    assert.ok(result.problems.includes('Check "e2e" is not-run'));
  });

  it('refuses unmet acceptance criteria when require_criteria is true', () => {
    const result = evaluateEvidence(
      `
### Claim
Ship the gate.

### Files changed
- src/evidence.mjs

### Checks
- unit tests: pass

### Acceptance criteria
- Gate refuses missing evidence
- CLI exits 1 on refusal (check: unit tests)
`,
      { requireCriteria: true },
    );
    assert.equal(result.ok, false);
    assert.ok(
      result.problems.includes('Acceptance criterion "Gate refuses missing evidence" is not mapped to a check'),
    );
  });

  it('passes when every acceptance criterion maps to a passing check', () => {
    const result = evaluateEvidence(
      `
### Claim
Ship the gate.

### Files changed
- src/evidence.mjs

### Checks
- unit tests: pass

### Acceptance criteria
- Gate refuses missing evidence (check: unit tests)
- CLI exits 1 on refusal (check: unit tests)
`,
      { requireCriteria: true },
    );
    assert.equal(result.ok, true);
  });
});

describe('gate copy', () => {
  it('states that only the evidence format was checked', () => {
    assert.equal(
      COMMENT_FOOTER,
      'Evidence format checked by [domaru-gate](https://domaru.app/?utm_source=github-action&utm_medium=oss&utm_campaign=domaru-gate) — add human-approved acceptance criteria, org-wide policy, and GitHub-signed CI receipts with hosted Domaru.',
    );
  });
});

describe('renderComment', () => {
  it('renders a passing comment with the marker and footer', () => {
    const result = evaluateEvidence(validEvidence);
    const comment = renderComment(result);
    assert.ok(comment.startsWith(COMMENT_MARKER));
    assert.match(comment, /## Evidence format checked by domaru-gate/);
    assert.match(comment, /Add Domaru Gate so pull requests must include structured evidence/);
    assert.match(comment, /unit tests: pass/);
    assert.ok(comment.includes(COMMENT_FOOTER));
    assert.doesNotMatch(comment, /Verified by Domaru/);
  });

  it('renders a refusal comment listing exact problems', () => {
    const result = evaluateEvidence(`
### Files changed
- src/evidence.mjs

### Checks
- unit tests: fail
`);
    const comment = renderComment(result);
    assert.ok(comment.includes(COMMENT_MARKER));
    assert.match(comment, /## Evidence format check refused/);
    assert.match(comment, /Missing claim/);
    assert.match(comment, /Check "unit tests" failed/);
    assert.ok(comment.includes(COMMENT_FOOTER));
    assert.doesNotMatch(comment, /Verified by Domaru/);
  });
});
