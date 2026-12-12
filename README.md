# Domaru

Domaru is the control room for a team of coding agents. It hands them work, checks their proof, and pulls in a person only when a decision is needed.

- Website: https://www.domaru.app
- Connect your agents: https://www.domaru.app/docs/agents (Markdown copy: https://domaru.app/docs/agents.md)
- MCP endpoint: https://domaru.app/api/v1/mcp (Streamable HTTP)
- Made by Rafiq Labs Inc.

This repository holds public setup notes and registry metadata for Domaru. It does not contain the Domaru product source code, which is private.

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

- [server.json](server.json): metadata for the official MCP Registry (`app.domaru/domaru`).
- [examples/](examples/): MCP client configuration for Codex, Devin and Factory Droid.
- [SECURITY.md](SECURITY.md): how to report a security issue.

## Contact

- Product and company questions: support@domaru.app
- Security reports: zaeem@domaru.app

## License

The text and examples in this repository are under the [MIT License](LICENSE). This does not license the Domaru product or service, which are governed by the [Terms of Service](https://domaru.app/terms).
