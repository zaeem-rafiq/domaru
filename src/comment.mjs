import { CHECKED_BY, COMMENT_FOOTER, COMMENT_MARKER } from './constants.mjs';

function formatChecks(checks) {
  if (!checks.length) return '- none listed';
  return checks.map((check) => `- ${check.name}: ${check.status ?? 'missing status'}`).join('\n');
}

function formatFiles(files) {
  if (!files.length) return '- none listed';
  return files.map((file) => `- \`${file}\``).join('\n');
}

function formatCriteria(criteria) {
  if (!criteria.length) return '';
  const lines = ['', '**Acceptance criteria:**'];
  for (const criterion of criteria) {
    const mapping = criterion.check ? ` → ${criterion.check}` : ' → unmapped';
    lines.push(`- ${criterion.text}${mapping}`);
  }
  return lines.join('\n');
}

export function renderComment(result) {
  const lines = [COMMENT_MARKER, ''];

  if (result.ok) {
    lines.push(`## ${CHECKED_BY}`, '');
    lines.push(`**Claim:** ${result.evidence.claim}`, '');
    lines.push('**Files changed:**');
    lines.push(formatFiles(result.evidence.files), '');
    lines.push('**Checks:**');
    lines.push(formatChecks(result.evidence.checks));
    const criteria = formatCriteria(result.evidence.criteria);
    if (criteria) lines.push(criteria);
  } else {
    lines.push('## Evidence format check refused', '');
    lines.push('This pull request is missing required evidence or has a failed check:', '');
    for (const problem of result.problems) {
      lines.push(`- ${problem}`);
    }
  }

  lines.push('', COMMENT_FOOTER, '');
  return lines.join('\n');
}

export function renderCliReport(result) {
  if (result.ok) {
    return [
      CHECKED_BY,
      `Claim: ${result.evidence.claim}`,
      `Files changed: ${result.evidence.files.join(', ')}`,
      `Checks: ${result.evidence.checks.map((check) => `${check.name}=${check.status}`).join(', ')}`,
    ].join('\n');
  }

  return ['Evidence format check refused', ...result.problems.map((problem) => `- ${problem}`)].join('\n');
}
