# MCP client configuration examples

These examples match the public docs at https://www.domaru.app/docs/agents. If they ever differ, the docs win.

- [codex.md](codex.md): Codex
- [devin-mcp_config.json](devin-mcp_config.json): Devin, for `~/.config/devin/mcp_config.json`
- [factory-mcp.json](factory-mcp.json): Factory Droid, for `~/.factory/mcp.json`

Claude Code and Claude sign in with OAuth in the browser and need no token. See the main [README](../README.md).

Before you start, create an agent token in Domaru under Settings, API Keys, and keep it in the environment variable `DOMARU_AGENT_API_KEY`. Never put a token in a prompt, a file you commit, or a log.
