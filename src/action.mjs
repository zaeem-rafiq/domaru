import { readFile } from 'node:fs/promises';
import { renderComment } from './comment.mjs';
import { CHECKED_BY } from './constants.mjs';
import { evaluateEvidence, formatProblems } from './evidence.mjs';
import { parseBoolean, upsertGateComment } from './github.mjs';

function readInput(env, name, fallback = '') {
  const underscored = name.replace(/ /g, '_').toUpperCase();
  return env[`INPUT_${underscored}`] ?? env[`INPUT_${underscored.replace(/-/g, '_')}`] ?? fallback;
}

function annotate(kind, message) {
  const escaped = String(message).replace(/\n/g, '%0A');
  console.log(`::${kind}::${escaped}`);
}

export async function runAction({
  env = process.env,
  readFileImpl = readFile,
  fetchImpl = fetch,
} = {}) {
  const eventName = env.GITHUB_EVENT_NAME ?? '';
  if (eventName && eventName !== 'pull_request') {
    annotate('error', `Domaru Gate runs on pull_request events (got ${eventName}).`);
    return 1;
  }

  const eventPath = env.GITHUB_EVENT_PATH;
  if (!eventPath) {
    annotate('error', 'GITHUB_EVENT_PATH is missing; Domaru Gate needs the pull_request event payload.');
    return 1;
  }

  const event = JSON.parse(await readFileImpl(eventPath, 'utf8'));
  const pullRequest = event.pull_request;
  if (!pullRequest) {
    annotate('error', 'Domaru Gate needs a pull_request payload.');
    return 1;
  }

  const requireCriteria = parseBoolean(readInput(env, 'REQUIRE_CRITERIA'), false);
  const postComment = parseBoolean(readInput(env, 'POST_COMMENT'), true);
  const token = readInput(env, 'GITHUB_TOKEN') || env.GITHUB_TOKEN || '';

  const result = evaluateEvidence(pullRequest.body ?? '', { requireCriteria });
  const comment = renderComment(result);

  if (result.ok) {
    console.log(CHECKED_BY);
    console.log(`Claim: ${result.evidence.claim}`);
  } else {
    console.error('Evidence format check refused');
    console.error(formatProblems(result.problems));
    for (const problem of result.problems) annotate('error', problem);
  }

  if (postComment) {
    if (!token) {
      annotate('error', 'github_token is required to post the Domaru Gate comment.');
      return 1;
    }

    const repository = env.GITHUB_REPOSITORY || event.repository?.full_name;
    if (!repository || !repository.includes('/')) {
      annotate('error', 'Could not determine the repository for the Domaru Gate comment.');
      return 1;
    }

    const [owner, repo] = repository.split('/');
    try {
      const posted = await upsertGateComment({
        token,
        owner,
        repo,
        issueNumber: pullRequest.number,
        body: comment,
        fetchImpl,
      });
      if (posted?.html_url) console.log(`Comment: ${posted.html_url}`);
    } catch (error) {
      annotate('error', error.message);
      return 1;
    }
  }

  return result.ok ? 0 : 1;
}
