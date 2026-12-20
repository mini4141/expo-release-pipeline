// Generates the self-hosted Supabase JWT secret, anon/service keys and the OTA admin token into .local/cloud-secrets.env.
import { createHmac, randomBytes } from "node:crypto";
import { existsSync, mkdirSync, writeFileSync } from "node:fs";

const file = ".local/cloud-secrets.env";
if (existsSync(file)) process.exit(0);
const b64 = (o) => Buffer.from(JSON.stringify(o)).toString("base64url");
const secret = randomBytes(32).toString("hex");
const jwt = (role) => {
  const head = b64({ alg: "HS256", typ: "JWT" });
  const body = b64({ iss: "supabase", role, iat: Math.floor(Date.now() / 1000), exp: Math.floor(Date.now() / 1000) + 3 * 86400 });
  return `${head}.${body}.${createHmac("sha256", secret).update(`${head}.${body}`).digest("base64url")}`;
};
mkdirSync(".local", { recursive: true });
writeFileSync(file, `JWT_SECRET=${secret}\nANON_KEY=${jwt("anon")}\nSERVICE_KEY=${jwt("service_role")}\nOTA_ADMIN_TOKEN=${randomBytes(16).toString("hex")}\n`);
