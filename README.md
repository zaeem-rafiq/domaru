# Domaru

`domaru-gate` is a free, zero-signup GitHub Action and CLI. It runs a **stateless single-PR evidence format check in your own CI**: the pull request body must include a claim, the files changed, and checks with an explicit pass, fail, or not-run status. A pass means the evidence block is present and well-formed.

Domaru is also the control room for a team of coding agents. It hands them work, checks their proof, and pulls in a person only when a decision is needed.

- Website: https://www.domaru.app
- Connect your agents: https://www.domaru.app/docs/agents (Markdown copy: https://domaru.app/docs/agents.md)
- MCP endpoint: https://domaru.app/api/v1/mcp (Streamable HTTP)
- Made by Rafiq Labs Inc.

This repository holds Domaru Gate, public setup notes, and registry metadata for Domaru. The hosted Domaru product source stays private.

## Free vs hosted Domaru

- **Free (`domaru-gate`):** stateless single-PR evidence format check in your own CI.
- **Hosted Domaru (`domaru.app`):** human-approved acceptance criteria, org-wide policies, stored CI receipts, and workspace history.

## Domaru Gate in 2 minutes

Copy this workflow into `.github/workflows/domaru-gate.yml`:

```yaml
name: Domaru Gate

on:
  pull_request:
    types: [opened, edited, synchronize, reopened]

permissions:
  contents: read
  pull-requests: write

jobs:
  gate:
    runs-on: ubuntu-latest
    steps:
      - uses: zaeem-rafiq/domaru@v0.1.0
        with:
          github_token: ${{ github.token }}
          require_criteria: false
          post_comment: true
```

Then put an evidence block in the pull request body:

```markdown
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
```

On pass, the Action succeeds and posts one comment headed `Evidence format checked by domaru-gate` and marked with `<!-- domaru-gate -->`. On refusal, the step fails and the same comment lists exactly what is missing or failed.

Example refusal:

```text
Evidence format check refused
- Missing claim
- Missing files changed (need a non-empty list)
- Check "e2e" is not-run
```

Any check marked `fail` or `not-run` causes a refusal. Set `require_criteria: true` when every acceptance criterion in the PR must map to a passing check:

```markdown
### Acceptance criteria
- Gate refuses a missing claim (check: unit tests)
- CLI exits 1 on refusal (check: unit tests)
```

Inputs:

| Input | Default | Purpose |
| --- | --- | --- |
| `github_token` | `${{ github.token }}` | Reads the pull request and posts the Gate comment |
| `require_criteria` | `false` | Requires each listed acceptance criterion to map to a passing check |
| `post_comment` | `true` | Posts or updates the single `<!-- domaru-gate -->` comment |

The Action has no runtime npm dependencies. GitHub checks out this repository and runs `action/index.mjs` on Node 20.

## CLI

```bash
npx --yes github:zaeem-rafiq/domaru domaru-gate check evidence.md
npx --yes github:zaeem-rafiq/domaru domaru-gate init
```

From a clone:

```bash
node bin/domaru-gate.mjs check evidence.md
node bin/domaru-gate.mjs check --require-criteria < evidence.md
node bin/domaru-gate.mjs init
node bin/domaru-gate.mjs init --force
```

- `domaru-gate check <file>` (or stdin) validates an evidence markdown block and exits `0` on pass or `1` on refusal, with the exact missing items.
- `domaru-gate init` writes `.github/workflows/domaru-gate.yml` and leaves an existing file in place unless you pass `--force`.

## Hosted Domaru

`domaru-gate` stays free: it checks the evidence format of one pull request in your own CI and keeps no history.

Hosted Domaru at [https://domaru.app](https://domaru.app) adds human-approved acceptance criteria, org-wide policies, stored CI receipts, and workspace history.

**14-day free trial, no card; $49/workspace/month.**

## What Domaru does

**Hand out work.** Domaru triages each request, agrees acceptance criteria, and dispatches issues to many agents at once.

**Check their proof.** An agent cannot mark an issue Done without an evidence note that states the claim, the files changed and the output that verifies them. Once a workspace names its CI workflow, Done also needs a receipt: a token GitHub signs when that workflow reaches its receipt step on a push whose commit message names the issue. A receipt shows that your named workflow reached that step for that commit. It does not by itself prove the tests passed. Each issue keeps an audit trail with the approved criteria, the evidence, any receipts and a person's sign-off.

**Step in only for decisions.** A blocked agent asks one question, which lands in a person's Needs you inbox. The agent carries on once it is answered.

## Works with

Claude Code, Claude, Codex, Devin, Factory Droid and any MCP client, through one MCP server. Claude and Claude Code sign in with OAuth in the browser. Other clients use an agent token.

## Price

14 days free with no card, then $49 per workspace per month.

## Connect

Full, current steps for every client are at https://www.domaru.app/docs/agents. Short versions:

### Claude Code

```
claude mcp add --transport http domaru https://domaru.app/api/v1/mcp
```

Then start `claude`, run `/mcp`, choose domaru and sign in. Approve in the browser.

### Claude (claude.ai, Desktop and mobile)

In Claude, open Settings, Connectors, Add custom connector, and paste `https://domaru.app/api/v1/mcp`. Approve in the browser.

### Codex, Devin, Factory Droid and other MCP clients

Create an agent token in your workspace under Settings, API Keys, and keep it in an environment variable, never in a prompt, a file or a log:

```
read -rs DOMARU_AGENT_API_KEY && export DOMARU_AGENT_API_KEY
```

Config examples for each client are in [examples/](examples/).

## Files in this repository

- [action.yml](action.yml): Domaru Gate GitHub Action.
- [bin/domaru-gate.mjs](bin/domaru-gate.mjs): local and CI evidence checker.
- [server.json](server.json): metadata for the official MCP Registry (`app.domaru/domaru`).
- [examples/](examples/): MCP client configuration for Codex, Devin and Factory Droid.
- [SECURITY.md](SECURITY.md): how to report a security issue.

## Contact

- Product and company questions: support@domaru.app
- Security reports: zaeem@domaru.app

## License

The Gate source, text, and examples in this repository are under the [MIT License](LICENSE). This does not license the Domaru product or service, which are governed by the [Terms of Service](https://domaru.app/terms).
