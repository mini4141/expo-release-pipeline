import { execSync } from "node:child_process";
import { expect, test, type Page } from "@playwright/test";
import { coach, urls } from "./env";

const sh = (cmd: string) => execSync(cmd, { stdio: "inherit", env: { ...process.env, UPDATES_SERVER_URL: urls.updates } });
const label = async (page: Page) => page.getByTestId("badge-label").textContent();

test.describe.serial("OTA channels (headline)", () => {
  test.beforeAll(() => {
    sh("bash scripts/ota-publish.sh production 1.4.0");
    sh("bash scripts/ota-publish.sh experiment 1.4.1-exp");
  });

  test("experiment build receives 1.4.1-exp, production keeps 1.4.0", async ({ browser }) => {
    const prod = await browser.newPage();
    const exp = await browser.newPage();
    await prod.goto(urls.production);
    await exp.goto(urls.experiment);
    await expect(prod.getByTestId("badge-channel")).toHaveText("Channel: production");
    await expect(prod.getByTestId("badge-label")).toHaveText("Release: 1.4.0");
    await expect(exp.getByTestId("badge-channel")).toHaveText("Channel: experiment");
    await expect(exp.getByTestId("badge-label")).toHaveText("Release: 1.4.1-exp");
  });

  test("both builds log a drill and report events", async ({ browser }) => {
    for (const url of [urls.production, urls.experiment]) {
      const page = await browser.newPage();
      await page.goto(url);
      await expect(page.getByTestId("badge-update")).not.toHaveText("Update: embedded");
      await page.getByTestId("drill-kind").fill("sprint");
      await page.getByTestId("drill-reps").fill("6");
      await page.getByTestId("drill-submit").click();
      await expect(page.getByTestId("drill-item")).toHaveText("sprint x 6");
    }
  });

  test("dashboard shows events per channel", async ({ page }) => {
    await page.goto(`${urls.dashboard}/login`);
    await page.getByPlaceholder("email").fill(coach.email);
    await page.getByPlaceholder("password").fill(coach.password);
    await page.getByRole("button", { name: "Sign in" }).click();
    await expect(page.getByTestId("channel-production")).toBeVisible();
    await expect(page.getByTestId("channel-experiment")).toBeVisible();
    expect(Number(await page.getByTestId("count-production").textContent())).toBeGreaterThan(0);
    expect(Number(await page.getByTestId("count-experiment").textContent())).toBeGreaterThan(0);
  });

  test("promote makes production follow experiment, rollback restores it", async ({ page }) => {
    sh("bash scripts/ota-promote.sh");
    await page.goto(urls.production);
    await expect(page.getByTestId("badge-label")).toHaveText("Release: 1.4.1-exp");
    sh("bash scripts/ota-promote.sh rollback");
    await page.goto(urls.production);
    expect(await label(page)).toBe("Release: 1.4.0");
  });
});
