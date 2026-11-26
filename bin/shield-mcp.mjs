#!/usr/bin/env node
// shield-mcp            starts the stdio MCP server
// shield-mcp init ...   one-step quickstart: free trial key, MCP client config, connectivity check
const arg = process.argv[2]
if (arg === '--help' || arg === '-h' || arg === 'help') {
  process.stdout.write(`shield-mcp: Caelara Shield MCP server (stdio). Powered by Caelara Labs.

Usage:
  npx -y @caelaralabs/shield-mcp            start the stdio MCP server (for MCP clients)
  npx -y @caelaralabs/shield-mcp init       free trial key, MCP client config and a connectivity check
                                            (options: --email <address>, --config <path>, --dry-run)
  npx -y @caelaralabs/shield-mcp --version  print the version

Environment:
  CAELARA_KEY                 Caelara key sent as X-Caelara-Key (ck_trial_, ck_edge_ or ck_pass_)
  CAELARA_NO_AUTO_TRIAL=1     never request a free trial automatically
  CAELARA_SHIELD_URL          base URL (default https://shield.caelaralabs.com)
  CAELARA_SHIELD_TIMEOUT_MS   request timeout in milliseconds (default 3000)
  CAELARA_CLEARANCE           optional clearance_id from an earlier shield_preflight

Without a key, calls answer with pay-per-call terms. Keys and prepaid packs: https://caelaralabs.com/pass/?src=workbench
Heuristic screening — will miss attacks. No findings is not proof of safety.
`)
} else if (arg === '--version' || arg === '-v') {
  const { SERVER_INFO } = await import('../src/index.mjs')
  process.stdout.write(SERVER_INFO.version + '\n')
} else if (arg === 'init') {
  const { runInit } = await import('../src/init.mjs')
  process.exitCode = await runInit(process.argv.slice(3))
} else {
  const { runStdio } = await import('../src/index.mjs')
  runStdio()
}
