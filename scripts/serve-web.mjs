// Serves the two Expo web builds: production on 8081, experiment on 8082.
import { createServer } from "node:http";
import { existsSync, readFileSync } from "node:fs";
import { extname, join } from "node:path";

const types = { ".html": "text/html", ".js": "application/javascript", ".png": "image/png", ".json": "application/json", ".ico": "image/x-icon" };
const serve = (dir, port) =>
  createServer((req, res) => {
    const p = decodeURIComponent(new URL(req.url, "http://x").pathname);
    let f = join(dir, p);
    if (!existsSync(f) || p === "/") f = join(dir, "index.html");
    res.writeHead(200, { "content-type": types[extname(f)] ?? "application/octet-stream" }).end(readFileSync(f));
  }).listen(port, () => console.log(JSON.stringify({ level: "info", msg: "web build served", dir, port })));
serve(".local/web-production", 8081);
serve(".local/web-experiment", 8082);
