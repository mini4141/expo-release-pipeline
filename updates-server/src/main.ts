import { readFileSync } from "node:fs";
import { createApp } from "./server.ts";
import { log } from "./log.ts";
import { openStore } from "./store.ts";

const key = process.env.CODE_SIGNING_KEY ?? readFileSync(process.env.CODE_SIGNING_KEY_FILE ?? ".local/keys/private-key.pem", "utf8");
const app = await createApp(await openStore(), key, process.env.UPDATES_ADMIN_TOKEN ?? "local-admin-token");
const port = Number(process.env.PORT ?? 3100);
app.listen(port, () => log("info", "updates-server listening", { port, storage: process.env.UPDATES_STORAGE ?? "fs" }));
