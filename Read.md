# Broadcast Server

A simple real-time broadcast server and CLI client built with **Node.js**, **TypeScript**, and **WebSockets** (`ws`).

Clients connect to the server and send messages, which are broadcast to every other connected client — like a terminal group chat.

Project idea from [roadmap.sh — Broadcast Server](https://roadmap.sh/projects/broadcast-server).

## Features

- Start a WebSocket server or connect as a client from one CLI
- Messages broadcast to all other connected clients in real time
- Optional usernames (`--name`), with auto-generated names (`user-1`, `user-2`, …) as fallback
- Join / leave notifications
- Heartbeat (ping/pong) to detect and drop dead connections
- Input validation — malformed messages are ignored instead of crashing the server
- Graceful shutdown on `Ctrl+C` / `SIGTERM` — clients are notified before the server closes
- Friendly errors for common problems (port already in use, server not running)

## Requirements

- Node.js 22+
- npm

## Installation

```bash
git clone <your-repo-url>
cd websocket-broadcast-server
npm install
npm run build
chmod +x dist/cli.js
npm link
```

`npm link` makes the `broadcast-server` command available globally. To remove it later, run `npm unlink -g websocket-broadcast-server`.

## Usage

### Start the server

```bash
broadcast-server start
broadcast-server start --port 3000
```

### Connect a client

```bash
broadcast-server connect
broadcast-server connect --name alice
broadcast-server connect --host localhost --port 3000 --name bob
```

Type a message and press **Enter** to send it. Press **Ctrl+C** to quit.

### Options

| Option | Short | Default | Description |
|---|---|---|---|
| `--port` | `-p` | `8080` | Port to listen on / connect to |
| `--host` | `-H` | `localhost` | Server host (client only) |
| `--name` | `-n` | `user-N` | Display name (client only) |
| `--help` | `-h` | | Show usage |

### Example

```
# Terminal 1
$ broadcast-server start
Broadcast server is listening on ws://localhost:8080
+ alice connected (1 online)
+ bob connected (2 online)

# Terminal 2
$ broadcast-server connect -n alice
Connected to ws://localhost:8080. Type a message and press Enter (Ctrl+C to quit).
[2:41:05 PM] * bob joined
> hello bob!

# Terminal 3
$ broadcast-server connect -n bob
Connected to ws://localhost:8080. Type a message and press Enter (Ctrl+C to quit).
[2:41:12 PM] alice: hello bob!
```

## Development

Run directly from TypeScript without building:

```bash
npx tsx src/cli.ts start
npx tsx src/cli.ts connect --name alice
```

Type-check without emitting files:

```bash
npx tsc --noEmit
```

## Project Structure

```
src/
├── cli.ts      # Entry point — parses commands and options
├── server.ts   # WebSocket server: tracks clients, broadcasts, heartbeat, shutdown
├── client.ts   # Terminal client: reads input, sends messages, prints incoming ones
└── types.ts    # Shared message types (the client/server contract) and defaults
```

## How It Works

1. The server keeps a `Map` of connected sockets → client info (name, heartbeat status).
2. A client connects to `ws://host:port?name=<name>`; the server stores it and announces the join.
3. Client messages are sent as JSON. The server parses and validates them, then broadcasts to every other open socket.
4. On disconnect (or error), the client is removed from the map and a leave notice is broadcast.
5. Every 30 seconds the server pings all clients; any client that didn't reply to the previous ping is terminated.
6. On `SIGINT` / `SIGTERM`, the server closes every client with code `1001` ("going away"), then shuts down.

### Message Protocol

**Client → Server**

```json
{ "type": "chat", "text": "hello" }
```

**Server → Client**

```json
{ "type": "chat", "from": "alice", "text": "hello", "timestamp": 1764575000000 }
{ "type": "system", "text": "bob joined", "timestamp": 1764575000000 }
```


