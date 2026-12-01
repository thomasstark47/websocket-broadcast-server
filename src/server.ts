import { WebSocketServer, WebSocket, type RawData } from "ws";
import type { clientMessage, serverMessage } from "./types.js";

interface ClientInfo {
  name: string;
  isAlive: boolean;
}

export function startServer(port: number): void {
  const wss = new WebSocketServer({ port });
  const clients = new Map<WebSocket, ClientInfo>();
  let nextId = 1;
  let shuttingDown = false;

  function broadcast(msg: serverMessage, exclude?: WebSocket): void {
    const data = JSON.stringify(msg);
    for (const ws of clients.keys()) {
      if (ws !== exclude && ws.readyState === WebSocket.OPEN) {
        ws.send(data);
      }
    }
  }

  wss.on("listening", () => {
    console.log(`Broadcast server listening on ws://localhost:${port}`);
  });

  wss.on("error", (err) => {
    const code = (err as NodeJS.ErrnoException).code;
    console.error(code === "EADDRINUSE" ? `Port ${port} is already in use.` : `Server error: ${err.message}`);
    process.exit(1);
  });

  wss.on("connection", (ws, req) => {
    // Name comes from the URL, e.g. ws://localhost:8080?name=alice
    const url = new URL(req.url ?? "/", "http://localhost");
    const name = url.searchParams.get("name")?.trim() || `user-${nextId++}`;

    const info: ClientInfo = { name, isAlive: true };
    clients.set(ws, info);
    console.log(`+ ${name} connected (${clients.size} online)`);
    broadcast({ type: "system", text: `${name} joined`, timestamp: Date.now() }, ws);

    ws.on("pong", () => {
      info.isAlive = true;
    });

    ws.on("message", (raw: RawData) => {
      let msg: clientMessage;
      try {
        msg = JSON.parse(raw.toString());
      } catch {
        return; 
      }
      if (msg.type !== "chat" || typeof msg.text !== "string" || !msg.text.trim()) return;

      broadcast({ type: "chat", from: name, text: msg.text, timestamp: Date.now() }, ws);
    });

    const remove = () => {
      if (!clients.delete(ws)) return; 
      console.log(`- ${name} disconnected (${clients.size} online)`);
      if (!shuttingDown) {
        broadcast({ type: "system", text: `${name} left`, timestamp: Date.now() });
      }
    };

    ws.on("close", remove);
    ws.on("error", (err) => {
      console.error(`Error from ${name}: ${err.message}`);
      remove();
    });
  });

  //drop clients whose connection died without a clean close
  const heartbeat = setInterval(() => {
    for (const [ws, info] of clients) {
      if (!info.isAlive) {
        ws.terminate(); // triggers "close" → remove()
        continue;
      }
      info.isAlive = false;
      ws.ping();
    }
  }, 30_000);

  // Graceful shutdown
  const shutdown = () => {
    if (shuttingDown) return;
    shuttingDown = true;
    console.log("\nShutting down...");
    clearInterval(heartbeat);

    for (const ws of clients.keys()) {
      ws.close(1001, "Server shutting down"); // 1001 = "going away"
    }
    wss.close(() => {
      console.log("Server closed.");
      process.exit(0);
    });
    // Force-exit if some client never finishes the close handshake
    setTimeout(() => process.exit(1), 5000).unref();
  };

  process.on("SIGINT", shutdown);
  process.on("SIGTERM", shutdown);
}