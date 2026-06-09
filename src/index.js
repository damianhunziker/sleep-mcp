#!/usr/bin/env node
/**
 * Sleep MCP Server (STDIO Transport)
 *
 * Ein einfacher MCP-Server, der für X Sekunden "schläft" (pausiert).
 *
 * Transport: STDIO (JSON-RPC über stdin/stdout)
 * Der Server wird vom MCP-Client (z.B. Cline) gestartet.
 *
 * Wichtig bei STDIO:
 *   - Es darf NICHTS auf stdout geschrieben werden außer den JSON-RPC
 *     Messages, die das MCP-SDK selbst schreibt. Logging MUSS auf stderr.
 */

import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import {
  CallToolRequestSchema,
  ErrorCode,
  ListToolsRequestSchema,
  McpError,
} from '@modelcontextprotocol/sdk/types.js';
import { z } from 'zod';

// ===== Tool-Definitionen =====

const SleepArgsSchema = z.object({
  seconds: z
    .number()
    .positive()
    .describe('Anzahl der Sekunden, die gewartet werden soll'),
});

async function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

// ===== MCP Server =====

const server = new Server(
  { name: 'sleep-mcp', version: '1.0.0' },
  { capabilities: { tools: {} } }
);

server.setRequestHandler(ListToolsRequestSchema, async () => ({
  tools: [
    {
      name: 'sleep',
      description: 'Wartet (schläft) für die angegebene Anzahl an Sekunden. Nützlich für Timeouts oder Verzögerungen.',
      inputSchema: {
        type: 'object',
        properties: {
          seconds: {
            type: 'number',
            description: 'Anzahl der Sekunden, die gewartet werden soll (positive Zahl)',
          },
        },
        required: ['seconds'],
        additionalProperties: false,
      },
    },
  ],
}));

server.setRequestHandler(CallToolRequestSchema, async (request) => {
  if (request.params.name !== 'sleep') {
    throw new McpError(ErrorCode.MethodNotFound, `Unknown tool: ${request.params.name}`);
  }

  const parsed = SleepArgsSchema.safeParse(request.params.arguments);
  if (!parsed.success) {
    throw new McpError(ErrorCode.InvalidParams, `Invalid arguments: ${parsed.error.message}`);
  }

  const { seconds } = parsed.data;
  const ms = seconds * 1000;

  console.error(`[sleep-mcp] Sleeping for ${seconds} second(s)...`);
  const startTime = Date.now();
  await sleep(ms);
  const elapsed = ((Date.now() - startTime) / 1000).toFixed(2);

  return {
    content: [
      {
        type: 'text',
        text: JSON.stringify({
          message: `Slept for ${seconds} second(s)`,
          duration_seconds: seconds,
          elapsed_seconds: parseFloat(elapsed),
        }, null, 2),
      },
    ],
  };
});

server.onerror = (error) => {
  console.error('[sleep-mcp] Server error:', error);
};

// ===== Transport starten =====

const transport = new StdioServerTransport();

async function main() {
  await server.connect(transport);
  console.error('[sleep-mcp] Server running on stdio');
}

main().catch((error) => {
  console.error('[sleep-mcp] Fatal error:', error);
  process.exit(1);
});

// Graceful shutdown
process.on('SIGINT', () => {
  console.error('[sleep-mcp] Received SIGINT, shutting down...');
  process.exit(0);
});
process.on('SIGTERM', () => {
  console.error('[sleep-mcp] Received SIGTERM, shutting down...');
  process.exit(0);
});