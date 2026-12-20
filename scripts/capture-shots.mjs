// Screenshots for the proof folder (headless Chromium via Playwright). Usage: node scripts/capture-shots.mjs <outdir> [prefix]
import { chromium } from "@playwright/test";
import { mkdirSync, readFileSync } from "node:fs";

const [out, prefix = ""] = process.argv.slice(2);
mkdirSync(out, { recursive: true });
const urls = {
  production: process.env.PROD_URL ?? "http://127.0.0.1:8081",
  experiment: process.env.EXP_URL ?? "http://127.0.0.1:8082",
  dashboard: process.env.DASH_URL ?? "http://127.0.0.1:3200",
};
const browser = await chromium.launch();
const shot = async (page, name) => page.screenshot({ path: `${out}/${prefix}${name}.png`, fullPage: true });

const app = async (channel, name) => {
  const page = await browser.newPage({ viewport: { width: 520, height: 560 } });
  await page.goto(urls[channel]);
  await page.getByTestId("badge-update").waitFor();
  await page.waitForFunction(() => !document.querySelector('[data-testid="badge-update"]')?.textContent?.includes("checking"));
  await page.getByTestId("drill-kind").fill("sprint");
  await page.getByTestId("drill-reps").fill("6");
  await page.getByTestId("drill-submit").click();
  await page.getByTestId("drill-item").waitFor();
  await shot(page, name);
};
await app("production", "01-app-production");
await app("experiment", "04-app-experiment");

const page = await browser.newPage({ viewport: { width: 900, height: 700 } });
await page.goto(`${urls.dashboard}/login`);
await page.getByPlaceholder("email").fill("coach@example.test");
await page.getByPlaceholder("password").fill("demo-password-1");
await page.getByRole("button", { name: "Sign in" }).click();
await page.getByTestId("channel-table").waitFor();
await shot(page, "02-dashboard");
await page.getByTestId("channel-table").screenshot({ path: `${out}/${prefix}03-dashboard-channels.png` });

// GitHub Actions runs, rendered from `gh run list` output (there is no console login)
try {
  const runs = JSON.parse(readFileSync(".local/actions-runs.json", "utf8"));
  const rows = runs.map((r) => `<tr><td>${r.workflowName}</td><td>${r.displayTitle}</td><td>${r.conclusion || r.status}</td><td>${r.createdAt}</td></tr>`).join("");
  const p = await browser.newPage({ viewport: { width: 1000, height: 600 } });
  await p.setContent(`<body style="font-family:system-ui;margin:20px"><h2>GitHub Actions runs (gh run list)</h2><table border=1 cellpadding=6><tr><th>workflow</th><th>title</th><th>result</th><th>created</th></tr>${rows}</table></body>`);
  await p.screenshot({ path: `${out}/${prefix}05-actions.png`, fullPage: true });
} catch {
  console.log("no .local/actions-runs.json: skipped 05-actions.png");
}
await browser.close();
