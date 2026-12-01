import WebSocket from "ws";
import readline from "node:readline";
import type { clientMessage, serverMessage } from "./types.js";

export function connect(host: string, port: number, name?: string): void {
  const address = `ws://${host}:${port}`;
  const url = name ? `${address}?name=${encodeURIComponent(name)}` : address;
  const ws = new WebSocket(url);
  let rl: readline.Interface | undefined;

  // Print an incoming message without mangling what the user is typing
  const print = (line: string) => {
    readline.clearLine(process.stdout, 0);
    readline.cursorTo(process.stdout, 0);
    console.log(line);
    rl?.prompt(true);
  };

  ws.on("open", () => {
    console.log(`Connected to ${address}. Type a message and press Enter (Ctrl+C to quit).`);

    rl = readline.createInterface({ input: process.stdin, output: process.stdout, prompt: "> " });
    rl.prompt();

    rl.on("line", (line) => {
      const text = line.trim();
      if (text && ws.readyState === WebSocket.OPEN) {
        const msg: clientMessage = { type: "chat", text };
        ws.send(JSON.stringify(msg));
      }
      rl?.prompt();
    });

    rl.on("SIGINT", () => rl?.close());
    rl.on("close", () => ws.close(1000, "Client quit"));
  });

  ws.on("message", (raw) => {
    let msg: serverMessage;
    try {
      msg = JSON.parse(raw.toString());
    } catch {
      return;
    }
    const time = new Date(msg.timestamp).toLocaleTimeString();
    print(msg.type === "chat" ? `[${time}] ${msg.from}: ${msg.text}` : `[${time}] * ${msg.text}`);
  });

  ws.on("close", (code, reason) => {
    const why = reason.toString();
    console.log(`\nDisconnected${why ? `: ${why}` : ""} (code ${code})`);
    process.exit(0);
  });

  ws.on("error", (err) => {
    const code = (err as NodeJS.ErrnoException).code;
    console.error(code === "ECONNREFUSED" ? `Could not connect to ${address}. Is the server running?` : `Connection error: ${err.message}`);
    process.exit(1);
  });
}