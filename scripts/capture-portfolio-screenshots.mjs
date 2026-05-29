import { mkdir } from "node:fs/promises";
import path from "node:path";
import { chromium } from "playwright";

const baseUrl = process.env.PORTFOLIO_BASE_URL ?? "http://localhost:3000";
const outputDir = path.join(process.cwd(), "public", "portfolio");
const email = process.env.PORTFOLIO_ADMIN_EMAIL ?? "admin@etika.local";
const password = process.env.PORTFOLIO_ADMIN_PASSWORD ?? "EtikaFlow2026!";

async function waitForWorkspace(page) {
  await page.getByText("Intelligent CRM for insurance").waitFor({ state: "visible", timeout: 30_000 });
  await page.waitForTimeout(1_200);
}

async function login(page) {
  await page.goto(`${baseUrl}/login`, { waitUntil: "domcontentloaded" });
  if ((await page.getByPlaceholder("Email").count()) === 0) return;

  await page.getByPlaceholder("Email").fill(email);
  await page.getByPlaceholder("Password").fill(password);
  await page.getByRole("button", { name: "Sign in" }).click();
  await waitForWorkspace(page);
}

async function clickNav(page, label) {
  await page.locator("nav").getByRole("button", { name: label, exact: true }).click();
  await page.waitForTimeout(900);
}

async function capture(page, name) {
  await page.screenshot({ path: path.join(outputDir, name), fullPage: false });
}

async function main() {
  await mkdir(outputDir, { recursive: true });

  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage({
    deviceScaleFactor: 1,
    viewport: { width: 1440, height: 920 },
  });

  await login(page);
  await capture(page, "dashboard-desktop.png");

  await clickNav(page, "Clients");
  await capture(page, "clients-desktop.png");

  await clickNav(page, "Documents");
  await capture(page, "documents-desktop.png");

  await clickNav(page, "AI");
  await capture(page, "ai-desktop.png");

  await clickNav(page, "Team");
  await capture(page, "team-desktop.png");

  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(baseUrl, { waitUntil: "domcontentloaded" });
  await waitForWorkspace(page);
  await capture(page, "dashboard-mobile.png");

  await browser.close();
  console.log(`Portfolio screenshots saved in ${outputDir}`);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
