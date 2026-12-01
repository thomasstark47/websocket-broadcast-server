#!/usr/bin/env node
import { parseArgs } from "node:util";
import { startServer } from "./server.js";
import { connect } from "./client.js";
import { DEFAULT_HOST, DEFAULT_PORT } from "./types.js";

const usage = `Usage:
  broadcast-server start   [--port <n>]
  broadcast-server connect [--host <h>] [--port <n>] [--name <name>]`;

let parsed;
try {
  parsed = parseArgs({
    allowPositionals: true,
    options: {
      port: { type: "string", short: "p" },
      host: { type: "string", short: "H" },
      name: { type: "string", short: "n" },
      help: { type: "boolean", short: "h" },
    },
  });
} catch (err) {
  console.error((err as Error).message + "\n\n" + usage);
  process.exit(1);
}

const { positionals, values } = parsed;
const port = values.port ? Number(values.port) : DEFAULT_PORT;

if (!Number.isInteger(port) || port < 1 || port > 65535) {
  console.error(`Invalid port: ${values.port}`);
  process.exit(1);
}

switch (values.help ? "help" : positionals[0]) {
  case "start":
    startServer(port);
    break;
  case "connect":
    connect(values.host ?? DEFAULT_HOST, port, values.name);
    break;
  default:
    console.log(usage);
    process.exit(positionals[0] && !values.help ? 1 : 0);
}