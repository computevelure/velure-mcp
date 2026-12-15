# Velure MCP

Local Model Context Protocol server using the official TypeScript SDK v1 maintenance line. Connects an MCP client to Velure's local HTTP API through Velure SDK. Node.js 20+ and Git.

Start [Velure API](https://github.com/computevelure/velure-api) first, then install dependencies here.

```sh
npm install --ignore-scripts
npm test
```

Example stdio MCP client configuration (replace the absolute path):

```json
{
  "mcpServers": {
    "velure": {
      "command": "node",
      "args": ["/absolute/path/to/velure-mcp/src/index.mjs"],
      "env": { "VELURE_API_URL": "http://127.0.0.1:8787" }
    }
  }
}
```

Tools: velure_health, velure_resolve, velure_workflow, velure_verify. Resolution and workflow calls may persist derived artifacts. Only predefined text-analysis workloads are supported. Do not send secrets: inputs are transmitted to the configured API. The default loopback API may run without authentication; protected API 0.2.0 is also supported. There is no hosted MCP service, wallet integration, or blockchain settlement. MCP client compatibility beyond the automated SDK test is not asserted.

[Website](https://velurecompute.tech)

## Protected API configuration

Set VELURE_API_TOKEN in the MCP server process environment using your local secret configuration. Use the same token as the API container. Do not commit tokens to GitHub or paste them into an AI prompt. The MCP server passes the token through Velure SDK, which requires HTTPS for authenticated non-loopback requests and rejects redirects. The token is not an MCP tool argument and is not included in normal tool results. Tests exercise authenticated and unauthorized requests against the actual API.
