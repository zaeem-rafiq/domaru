import { COMMENT_MARKER } from './constants.mjs';

const API_ROOT = 'https://api.github.com';

export function parseBoolean(value, defaultValue = false) {
  if (value == null || value === '') return defaultValue;
  const normalized = String(value).trim().toLowerCase();
  if (['true', '1', 'yes', 'on'].includes(normalized)) return true;
  if (['false', '0', 'no', 'off'].includes(normalized)) return false;
  return defaultValue;
}

export async function githubRequest({
  token,
  method,
  path,
  body,
  fetchImpl = fetch,
}) {
  const response = await fetchImpl(`${API_ROOT}${path}`, {
    method,
    headers: {
      Accept: 'application/vnd.github+json',
      Authorization: `Bearer ${token}`,
      'X-GitHub-Api-Version': '2022-11-28',
      'User-Agent': 'domaru-gate',
      ...(body ? { 'Content-Type': 'application/json' } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });

  const text = await response.text();
  let data = null;
  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      data = text;
    }
  }

  if (!response.ok) {
    const detail = typeof data === 'object' && data?.message ? data.message : text;
    const error = new Error(`GitHub API ${method} ${path} failed (${response.status}): ${detail}`);
    error.status = response.status;
    throw error;
  }

  return data;
}

export async function listIssueComments({ token, owner, repo, issueNumber, fetchImpl = fetch }) {
  const comments = [];
  for (let page = 1; page <= 20; page += 1) {
    const batch = await githubRequest({
      token,
      method: 'GET',
      path: `/repos/${owner}/${repo}/issues/${issueNumber}/comments?per_page=100&page=${page}`,
      fetchImpl,
    });
    comments.push(...batch);
    if (!Array.isArray(batch) || batch.length < 100) break;
  }
  return comments;
}

export async function upsertGateComment({
  token,
  owner,
  repo,
  issueNumber,
  body,
  fetchImpl = fetch,
}) {
  const comments = await listIssueComments({ token, owner, repo, issueNumber, fetchImpl });
  const existing = comments.find((comment) => String(comment.body ?? '').includes(COMMENT_MARKER));

  if (existing) {
    return githubRequest({
      token,
      method: 'PATCH',
      path: `/repos/${owner}/${repo}/issues/comments/${existing.id}`,
      body: { body },
      fetchImpl,
    });
  }

  return githubRequest({
    token,
    method: 'POST',
    path: `/repos/${owner}/${repo}/issues/${issueNumber}/comments`,
    body: { body },
    fetchImpl,
  });
}
