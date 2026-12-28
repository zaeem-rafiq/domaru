const STATUS_ALIASES = new Map([
  ['pass', 'pass'],
  ['passed', 'pass'],
  ['ok', 'pass'],
  ['success', 'pass'],
  ['fail', 'fail'],
  ['failed', 'fail'],
  ['failure', 'fail'],
  ['not-run', 'not-run'],
  ['not run', 'not-run'],
  ['notrun', 'not-run'],
  ['skipped', 'not-run'],
  ['pending', 'not-run'],
]);

const SECTION_ALIASES = new Map([
  ['claim', 'claim'],
  ['files changed', 'files'],
  ['files', 'files'],
  ['changed files', 'files'],
  ['checks', 'checks'],
  ['acceptance criteria', 'criteria'],
  ['criteria', 'criteria'],
]);

function normalizeNewlines(text) {
  return String(text ?? '').replace(/\r\n/g, '\n').replace(/\r/g, '\n');
}

function stripDecorations(value) {
  return String(value ?? '')
    .replace(/^[`*_]+|[`*_]+$/g, '')
    .trim();
}

function headingKey(raw) {
  const cleaned = stripDecorations(raw)
    .replace(/[:：]\s*$/, '')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();
  return SECTION_ALIASES.get(cleaned) ?? null;
}

function matchHeading(line) {
  const markdown = line.match(/^\s{0,3}#{1,6}\s+(.+?)\s*#*\s*$/);
  if (markdown) {
    const key = headingKey(markdown[1]);
    if (key) return { key, inline: '' };
  }

  const labeled = line.match(
    /^\s*(?:\*\*|__)?\s*(claim|files changed|files|changed files|checks|acceptance criteria|criteria)\s*(?:\*\*|__)?\s*(?::\s*(.*))?$/i,
  );
  if (!labeled) return null;

  const key = headingKey(labeled[1]);
  if (!key) return null;
  return { key, inline: (labeled[2] ?? '').trim() };
}

function parseStatus(raw) {
  if (raw == null) return null;
  const normalized = String(raw).trim().toLowerCase().replace(/[_]+/g, '-');
  return STATUS_ALIASES.get(normalized) ?? STATUS_ALIASES.get(normalized.replace(/-/g, ' ')) ?? null;
}

function parseListItem(line) {
  const match = line.match(/^\s*(?:[-*+]|\d+[.)])\s+(.*)$/);
  return match ? match[1].trim() : null;
}

function parseClaim(block) {
  return block
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => line && !/^<!--.*-->$/.test(line))
    .join(' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function parseFiles(block) {
  const files = [];
  const lines = block.split('\n');
  let sawList = false;

  for (const line of lines) {
    const item = parseListItem(line);
    if (item) {
      sawList = true;
      const value = stripDecorations(item.replace(/^`(.+)`$/, '$1'));
      if (value) files.push(value);
    }
  }

  if (sawList) return files;

  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || /^<!--.*-->$/.test(trimmed)) continue;
    for (const part of trimmed.split(',')) {
      const value = stripDecorations(part.replace(/^`(.+)`$/, '$1'));
      if (value) files.push(value);
    }
  }

  return files;
}

function parseCheckLine(raw) {
  const text = raw.trim();
  if (!text) return null;

  const bracket = text.match(/^\[([^\]]+)\]\s+(.+)$/);
  if (bracket) {
    return { name: stripDecorations(bracket[2]), status: parseStatus(bracket[1]), rawStatus: bracket[1] };
  }

  const paren = text.match(/^(.+?)\s+\(([^)]+)\)\s*$/);
  if (paren && parseStatus(paren[2])) {
    return { name: stripDecorations(paren[1]), status: parseStatus(paren[2]), rawStatus: paren[2] };
  }

  const split = text.match(/^(.+?)\s*(?::|—|--|-)\s*([A-Za-z][A-Za-z -]*)$/);
  if (split) {
    return {
      name: stripDecorations(split[1]),
      status: parseStatus(split[2]),
      rawStatus: split[2].trim(),
    };
  }

  return { name: stripDecorations(text), status: null, rawStatus: null };
}

function parseChecks(block) {
  const checks = [];
  for (const line of block.split('\n')) {
    const item = parseListItem(line);
    const source = item ?? (line.trim() && !line.trim().startsWith('#') ? line.trim() : null);
    if (!source) continue;
    const parsed = parseCheckLine(source);
    if (parsed?.name) checks.push(parsed);
  }
  return checks;
}

function parseCriterionLine(raw) {
  const text = raw.trim();
  if (!text) return null;

  const mapped =
    text.match(/^(.*?)\s*\(\s*check\s*:\s*([^)]+?)\s*\)\s*$/i) ||
    text.match(/^(.*?)\s*(?:→|->|=>)\s*(.+)$/) ||
    text.match(/^\[([^\]]+)\]\s+(.+)$/);

  if (mapped) {
    if (mapped[0].startsWith('[')) {
      return { text: stripDecorations(mapped[2]), check: stripDecorations(mapped[1]) };
    }
    return { text: stripDecorations(mapped[1]), check: stripDecorations(mapped[2]) };
  }

  return { text: stripDecorations(text), check: null };
}

function parseCriteria(block) {
  const criteria = [];
  for (const line of block.split('\n')) {
    const item = parseListItem(line);
    if (item) {
      const parsed = parseCriterionLine(item);
      if (parsed?.text) criteria.push(parsed);
      continue;
    }

    const table = line.match(/^\s*\|(.+)\|\s*$/);
    if (!table) continue;
    const cells = table[1].split('|').map((cell) => cell.trim());
    if (cells.length < 2) continue;
    if (/^:?-+:?$/.test(cells[0]) || /^criterion$/i.test(cells[0])) continue;
    criteria.push({
      text: stripDecorations(cells[0]),
      check: stripDecorations(cells[1]) || null,
    });
  }
  return criteria;
}

export function parseEvidence(markdown) {
  const lines = normalizeNewlines(markdown).split('\n');
  const buffers = { claim: [], files: [], checks: [], criteria: [] };
  let current = null;

  for (const line of lines) {
    const heading = matchHeading(line);
    if (heading) {
      current = heading.key;
      if (heading.inline) buffers[current].push(heading.inline);
      continue;
    }
    if (current) buffers[current].push(line);
  }

  return {
    claim: parseClaim(buffers.claim.join('\n')),
    files: parseFiles(buffers.files.join('\n')),
    checks: parseChecks(buffers.checks.join('\n')),
    criteria: parseCriteria(buffers.criteria.join('\n')),
  };
}

function namesMatch(left, right) {
  return stripDecorations(left).toLowerCase() === stripDecorations(right).toLowerCase();
}

export function evaluateEvidence(markdown, { requireCriteria = false } = {}) {
  const evidence = parseEvidence(markdown);
  const problems = [];

  if (!evidence.claim) {
    problems.push('Missing claim');
  }

  if (evidence.files.length === 0) {
    problems.push('Missing files changed (need a non-empty list)');
  }

  if (evidence.checks.length === 0) {
    problems.push('Missing checks (need at least one check with pass/fail/not-run status)');
  }

  for (const check of evidence.checks) {
    if (!check.status) {
      problems.push(
        `Check "${check.name}" is missing an explicit pass/fail/not-run status`,
      );
      continue;
    }
    if (check.status === 'fail') {
      problems.push(`Check "${check.name}" failed`);
    } else if (check.status === 'not-run') {
      problems.push(`Check "${check.name}" is not-run`);
    }
  }

  if (requireCriteria) {
    if (evidence.criteria.length === 0) {
      problems.push('Acceptance criteria are required but none were listed');
    }

    for (const criterion of evidence.criteria) {
      if (!criterion.check) {
        problems.push(`Acceptance criterion "${criterion.text}" is not mapped to a check`);
        continue;
      }

      const mapped = evidence.checks.find((check) => namesMatch(check.name, criterion.check));
      if (!mapped) {
        problems.push(
          `Acceptance criterion "${criterion.text}" maps to check "${criterion.check}", which is not listed`,
        );
        continue;
      }
      if (mapped.status !== 'pass') {
        const status = mapped.status ?? 'missing status';
        problems.push(
          `Acceptance criterion "${criterion.text}" maps to check "${criterion.check}", which is ${status}`,
        );
      }
    }
  }

  return {
    ok: problems.length === 0,
    problems,
    evidence,
  };
}

export function formatProblems(problems) {
  return problems.map((problem) => `- ${problem}`).join('\n');
}
