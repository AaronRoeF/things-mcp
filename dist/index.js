import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { CallToolRequestSchema, ListToolsRequestSchema, } from '@modelcontextprotocol/sdk/types.js';
import { thingsTools, handleThingsTool } from './things.js';
const log = (...args) => console.error('[things-mcp]', ...args);
// --- MCP Server ---
const server = new Server({ name: 'things-mcp', version: '1.0.0' }, { capabilities: { tools: {} } });
server.setRequestHandler(ListToolsRequestSchema, async () => ({
    tools: thingsTools,
}));
server.setRequestHandler(CallToolRequestSchema, async (request) => {
    const { name, arguments: args } = request.params;
    const safeArgs = (args ?? {});
    const result = handleThingsTool(name, safeArgs);
    if (result !== null) {
        return result;
    }
    return {
        content: [{ type: 'text', text: `Unknown tool: ${name}` }],
        isError: true,
    };
});
// --- Start ---
async function main() {
    log('Starting server...');
    const transport = new StdioServerTransport();
    await server.connect(transport);
    log(`Server ready — ${thingsTools.length} tools registered`);
}
main().catch((error) => {
    log('Fatal:', error instanceof Error ? error.message : error);
    process.exit(1);
});
//# sourceMappingURL=index.js.map