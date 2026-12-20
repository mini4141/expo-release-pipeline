// Prints which update each channel serves right now (what a device on that channel would receive).
const server = process.env.UPDATES_SERVER_URL ?? "http://127.0.0.1:3100";
const runtime = process.argv[2];
for (const channel of ["production", "experiment"]) {
  const res = await fetch(`${server}/api/manifest?channel=${channel}&runtime-version=${runtime}&platform=android`);
  const text = await res.text();
  const m = text.match(/name="manifest"[\s\S]*?\r\n\r\n(\{[\s\S]*?\})\r\n--/);
  const j = m ? JSON.parse(m[1]) : null;
  console.log(`${channel.padEnd(11)} -> ${j ? `${j.extra.expoClient.extra.releaseLabel}  (update ${j.id})` : "no update (embedded bundle)"}`);
}
