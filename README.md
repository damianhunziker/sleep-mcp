# sleep-mcp

A minimal MCP (Model Context Protocol) server with STDIO transport. It provides a single `sleep` tool that pauses execution for a given number of seconds.

## Why this exists

**Cline** (the agent you may be reading this from) **cannot use `sleep` internally**. Cline has a fixed timeout for LLM requests — calling `sleep` as a regular function would block the request and hit that timeout. This makes it impossible for Cline to wait reliably using native code alone.

**Roo** (another agent/IDE, [roo.xyz](https://roo.xyz) — formerly Roo Code) **does not have this limitation**. When Roo calls a tool, there is no short-circuited internal timeout that trips.

That is where this MCP server comes in:

- By exposing `sleep` as an **MCP tool**, the agent calls it **out-of-band** via STDIO – the LLM request completes, returns the result, and **the tool itself** performs the waiting on its own process.
- The agent burns **zero tokens** while waiting.
- No unpredictable behaviour – the agent won't kill your test or guess timing.
- Perfect for **integration tests**, **deployment scripts**, or any scenario where the agent must wait a deterministic amount of time before proceeding.

> ✅ **Where to use this MCP**: in agents that support normal STDIO MCP tools, but where native `sleep` / `wait` primitives are blocked by LLM request timeouts.

## How it works

The server listens on `stdin` for JSON-RPC requests and writes responses to `stdout` (the standard MCP STDIO pattern). Logging goes to `stderr`.

### Tool: `sleep`

| Parameter  | Type   | Required | Description                                      |
|------------|--------|----------|--------------------------------------------------|
| `seconds`  | number | yes      | Positive number of seconds to wait (e.g. `5`)    |

**Response** (JSON):
```json
{
  "message": "Slept for 5 second(s)",
  "duration_seconds": 5,
  "elapsed_seconds": 5.01
}
```

## Installation

```bash
git clone https://github.com/your-username/sleep-mcp.git
cd sleep-mcp
npm install
npm run build
```

## Usage with Cline

Add the following to your Cline MCP configuration (`cline_mcp_settings.json`):

```json
{
  "mcpServers": {
    "sleep-mcp": {
      "command": "node",
      "args": ["/absolute/path/to/sleep-mcp/dist/index.js"],
      "timeout": 1800
    }
  }
}
```

> **`timeout` (in seconds):** The MCP server timeout in the configuration controls how long Cline waits for the MCP tool process to respond. Since `sleep` can block for many seconds or even minutes, set this high enough to cover the longest `sleep` duration you plan to use. The example above sets 1800 seconds (30 minutes). If the timeout is too low, Cline will abort the tool call before the sleep completes.

After restarting Cline, the `sleep` tool will be available. You can then ask:

> "Wait 10 seconds using sleep-mcp, then continue."

## Usage with Roo / Roo Code

Same configuration:

```json
{
  "mcpServers": {
    "sleep-mcp": {
      "command": "node",
      "args": ["/absolute/path/to/sleep-mcp/dist/index.js"],
      "timeout": 1800
    }
  }
}
```

## Development

```bash
npm run dev      # Run with tsx (hot reload)
npm run build    # Compile TypeScript → dist/
npm run start    # Run compiled version
bash test.sh     # Run the automated test (tools/list + sleep 2s)
```

## Project structure

```
sleep-mcp/
├── src/index.ts       # MCP server implementation
├── dist/index.js      # Compiled output
├── package.json       # Dependencies & scripts
├── tsconfig.json      # TypeScript configuration
└── test.sh            # Quick integration test
```

## License

ISC# sleep-mcp
