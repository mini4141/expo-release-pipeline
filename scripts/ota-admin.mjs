// promote | rollback | state against the updates server
const [cmd, ...args] = process.argv.slice(2);
const server = process.env.UPDATES_SERVER_URL ?? "http://127.0.0.1:3100";
const token = process.env.UPDATES_ADMIN_TOKEN ?? "local-admin-token";
const call = async (path, body) => {
  const res = await fetch(`${server}${path}`, { method: "POST", headers: { authorization: `Bearer ${token}`, "content-type": "application/json" }, body: JSON.stringify(body) });
  const text = await res.text();
  console.log(`${cmd} -> HTTP ${res.status} ${text}`);
  if (!res.ok) process.exit(1);
};
if (cmd === "promote") await call("/admin/promote", { from: args[0], to: args[1], runtimeVersion: args[2] });
else if (cmd === "rollback") await call("/admin/rollback", { channel: args[0], runtimeVersion: args[1] });
else if (cmd === "state") console.log(JSON.stringify(await (await fetch(`${server}/api/state`)).json(), null, 2));
else {
  console.error("usage: ota-admin.mjs promote <from> <to> <runtime> | rollback <channel> <runtime> | state");
  process.exit(2);
}
