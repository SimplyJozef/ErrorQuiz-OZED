import { createHash, timingSafeEqual } from "node:crypto";
import http from "node:http";

const KEY = process.env.MODEL_KEY;
const PORT = Number(process.env.PROXY_PORT ?? 11435);
const OLLAMA = process.env.OLLAMA_URL ?? "http://localhost:11434";

if (!KEY) {
  console.error("Chýba MODEL_KEY v .env.local.");
  process.exit(1);
}

const digest = (s: string) => createHash("sha256").update(s).digest();
const expected = digest(`Bearer ${KEY}`);

http
  .createServer(async (req, res) => {
    if (req.method !== "POST" || req.url !== "/api/chat") {
      res.writeHead(404).end();
      return;
    }
    if (!timingSafeEqual(digest(req.headers.authorization ?? ""), expected)) {
      res.writeHead(401).end();
      return;
    }
    const chunks: Buffer[] = [];
    for await (const chunk of req) chunks.push(chunk);
    try {
      const upstream = await fetch(`${OLLAMA}/api/chat`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: Buffer.concat(chunks),
      });
      const body = Buffer.from(await upstream.arrayBuffer());
      res.writeHead(upstream.status, { "Content-Type": "application/json" }).end(body);
      console.log(`${new Date().toLocaleTimeString()} ${upstream.status}`);
    } catch (e) {
      console.error(e);
      res.writeHead(502).end();
    }
  })
  .listen(PORT, () => console.log(`Proxy beží na http://localhost:${PORT} -> ${OLLAMA}`));
