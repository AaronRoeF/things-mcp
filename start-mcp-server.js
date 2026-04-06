#!/usr/bin/env node

// All logging goes to stderr — stdout is reserved for MCP protocol
const log = (...args) => console.error(...args);

log('[things-mcp] Starting...');

import('./dist/index.js').catch((error) => {
  log('[things-mcp] Fatal:', error.message);
  process.exit(1);
});
