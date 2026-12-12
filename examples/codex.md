# Codex

Create an agent token in Domaru (Settings, API Keys) and export it as `DOMARU_AGENT_API_KEY`. Then:

```
codex mcp add domaru --url https://domaru.app/api/v1/mcp --bearer-token-env-var DOMARU_AGENT_API_KEY
```

Current steps: https://www.domaru.app/docs/agents
