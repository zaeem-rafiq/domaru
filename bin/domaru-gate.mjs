#!/usr/bin/env node

import { mkdir, readFile, writeFile, access } from 'node:fs/promises';
import { constants as fsConstants } from 'node:fs';
import path from 'node:path';
import { stdin } from 'node:process';
import { renderCliReport } from '../src/comment.mjs';
import { evaluateEvidence } from '../src/evidence.mjs';
import { renderWorkflow } from '../src/workflow.mjs';

function printHelp() {
  console.log(`Domaru Gate

Usage:
  domaru-gate check [file] [--require-criteria]
  domaru-gate init [--force]
  domaru-gate --help

check   Validate an evidence markdown block from a file or stdin.
        Exits 0 on pass and 1 on refusal.
init    Write .github/workflows/domaru-gate.yml. Refuses to overwrite unless --force.`);
}

async function readStdin() {
  const chunks = [];
  for await (const chunk of stdin) chunks.push(chunk);
  return Buffer.concat(chunks).toString('utf8');
}

async function exists(filePath) {
  try {
    await access(filePath, fsConstants.F_OK);
    return true;
  } catch {
    return false;
  }
}

async function runCheck(args) {
  const requireCriteria = args.includes('--require-criteria');
  const file = args.find((arg) => !arg.startsWith('-'));
  let markdown = '';

  if (file) {
    markdown = await readFile(path.resolve(file), 'utf8');
  } else if (!stdin.isTTY) {
    markdown = await readStdin();
  } else {
    console.error('Provide an evidence file or pipe markdown on stdin.');
    return 1;
  }

  const result = evaluateEvidence(markdown, { requireCriteria });
  const report = renderCliReport(result);
  if (result.ok) console.log(report);
  else console.error(report);
  return result.ok ? 0 : 1;
}

async function runInit(args) {
  const force = args.includes('--force');
  const target = path.resolve('.github/workflows/domaru-gate.yml');

  if ((await exists(target)) && !force) {
    console.error(`${target} already exists. Re-run with --force to overwrite.`);
    return 1;
  }

  await mkdir(path.dirname(target), { recursive: true });
  await writeFile(target, renderWorkflow(), 'utf8');
  console.log(`Wrote ${target}`);
  return 0;
}

async function main(argv) {
  const args = argv.slice(2);
  const command = args[0];

  if (!command || command === '--help' || command === '-h' || command === 'help') {
    printHelp();
    return command ? 0 : 1;
  }

  if (command === 'check') return runCheck(args.slice(1));
  if (command === 'init') return runInit(args.slice(1));

  console.error(`Unknown command: ${command}`);
  printHelp();
  return 1;
}

const code = await main(process.argv);
process.exit(code);
