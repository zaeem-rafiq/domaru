import assert from 'node:assert/strict';
import { mkdtemp, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { describe, it } from 'node:test';
import { runAction } from '../src/action.mjs';
import { CHECKED_BY, COMMENT_FOOTER, COMMENT_MARKER } from '../src/constants.mjs';

async function writeEvent(body) {
  const dir = await mkdtemp(path.join(tmpdir(), 'domaru-gate-event-'));
  const eventPath = path.join(dir, 'event.json');
  await writeFile(
    eventPath,
    JSON.stringify({
      pull_request: { number: 7, body },
      repository: { full_name: 'zaeem-rafiq/domaru' },
    }),
  );
  return eventPath;
}

describe('runAction', () => {
  it('posts a comment and succeeds when evidence is valid', async () => {
    const eventPath = await writeEvent(`### Claim
Ship the gate.

### Files changed
- src/action.mjs

### Checks
- unit tests: pass
`);
    const calls = [];
    const fetchImpl = async (url, options) => {
      calls.push({ url, method: options.method, body: options.body });
      if (options.method === 'GET') {
        return new Response(JSON.stringify([]), { status: 200 });
      }
      return new Response(JSON.stringify({ html_url: 'https://github.com/example/comment' }), {
        status: 201,
      });
    };

    const code = await runAction({
      env: {
        GITHUB_EVENT_NAME: 'pull_request',
        GITHUB_EVENT_PATH: eventPath,
        GITHUB_REPOSITORY: 'zaeem-rafiq/domaru',
        INPUT_GITHUB_TOKEN: 'token',
        INPUT_REQUIRE_CRITERIA: 'false',
        INPUT_POST_COMMENT: 'true',
      },
      fetchImpl,
    });

    assert.equal(code, 0);
    assert.equal(calls[0].method, 'GET');
    assert.equal(calls[1].method, 'POST');
    assert.match(calls[1].body, new RegExp(COMMENT_MARKER));
    assert.match(calls[1].body, new RegExp(CHECKED_BY));
    assert.ok(JSON.parse(calls[1].body).body.includes(COMMENT_FOOTER));
    assert.doesNotMatch(calls[1].body, /Verified by Domaru/);
  });

  it('updates an existing gate comment and fails when a check failed', async () => {
    const eventPath = await writeEvent(`### Claim
Ship the gate.

### Files changed
- src/action.mjs

### Checks
- unit tests: fail
`);
    const calls = [];
    const fetchImpl = async (url, options) => {
      calls.push({ url, method: options.method, body: options.body });
      if (options.method === 'GET') {
        return new Response(
          JSON.stringify([{ id: 99, body: `${COMMENT_MARKER}\nold` }]),
          { status: 200 },
        );
      }
      return new Response(JSON.stringify({ html_url: 'https://github.com/example/comment' }), {
        status: 200,
      });
    };

    const code = await runAction({
      env: {
        GITHUB_EVENT_NAME: 'pull_request',
        GITHUB_EVENT_PATH: eventPath,
        GITHUB_REPOSITORY: 'zaeem-rafiq/domaru',
        INPUT_GITHUB_TOKEN: 'token',
        INPUT_POST_COMMENT: 'true',
      },
      fetchImpl,
    });

    assert.equal(code, 1);
    assert.equal(calls[1].method, 'PATCH');
    assert.match(calls[1].url, /\/issues\/comments\/99$/);
    assert.match(calls[1].body, /Check \\"unit tests\\" failed/);
    assert.match(calls[1].body, /Evidence format check refused/);
    assert.ok(JSON.parse(calls[1].body).body.includes(COMMENT_FOOTER));
    assert.doesNotMatch(calls[1].body, /Verified by Domaru/);
  });
});
