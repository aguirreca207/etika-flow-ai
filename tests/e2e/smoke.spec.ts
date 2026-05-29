import { expect, request, test, type Page } from "@playwright/test";

const adminEmail = "admin@etika.local";
const adminPassword = "EtikaFlow2026!";

async function login(page: Page) {
  await page.goto("/login");
  await expect(page.getByRole("heading", { name: "Agent login" })).toBeVisible();
  await page.getByPlaceholder("Email").fill(adminEmail);
  await page.getByPlaceholder("Password").fill(adminPassword);
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page.getByText("Intelligent CRM for insurance")).toBeVisible({ timeout: 20_000 });
}

async function clickFirstAvailableNav(page: Page, labels: string[]) {
  for (const label of labels) {
    const button = page.locator("nav").getByRole("button", { name: label, exact: true });
    if ((await button.count()) > 0 && (await button.first().isVisible())) {
      await button.first().click();
      return;
    }
  }

  throw new Error(`No visible navigation button found for: ${labels.join(", ")}`);
}

test.describe("ETIKA Flow AI smoke", () => {
  test("protects core APIs without a session", async ({ baseURL }) => {
    const api = await request.newContext({ baseURL });

    const clients = await api.get("/api/clients");
    expect(clients.status()).toBe(401);

    const dashboard = await api.get("/api/dashboard");
    expect(dashboard.status()).toBe(401);

    await api.dispose();
  });

  test("logs in and exposes real command center navigation", async ({ page }) => {
    await login(page);

    await page.getByRole("button", { name: "Command K" }).click();
    await expect(page.getByText("Search, navigate, and operate")).toBeVisible();
    await expect(page.getByText("Open documents")).toBeVisible();
    await page.getByPlaceholder("Search clients, actions, AI, documents, automations...").fill("documents");
    await page.keyboard.press("Enter");

    await expect(page.getByText("Verification queue")).toBeVisible();
    await expect(page.locator('a[href="#"]')).toHaveCount(0);
  });

  test("loads operational modules without horizontal overflow", async ({ page }) => {
    await login(page);

    const navTargets: Array<{ buttons: string[]; text: string }> = [
      { buttons: ["Clients"], text: "Client operations ledger" },
      { buttons: ["Documents", "Docs"], text: "Verification queue" },
      { buttons: ["Automations", "Auto"], text: "Policy activation" },
      { buttons: ["AI"], text: "Twilio-ready queue" },
      { buttons: ["Team"], text: "Team members" },
    ];

    for (const target of navTargets) {
      await clickFirstAvailableNav(page, target.buttons);
      await expect(page.getByText(target.text)).toBeVisible();
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth > window.innerWidth + 2 || document.body.scrollWidth > window.innerWidth + 2,
      );
      expect(overflow).toBe(false);
    }
  });

  test("AI copilot generates actionable previews", async ({ page }) => {
    await login(page);
    await page.getByRole("button", { name: "AI", exact: true }).click();
    await page.getByRole("button", { name: "Summarize timeline", exact: true }).click();

    await expect(page.getByText("WhatsApp preview")).toBeVisible({ timeout: 20_000 });
    await expect(page.getByText("Copy WhatsApp")).toBeVisible();
    await expect(page.getByText("Copy email")).toBeVisible();
    await expect(page.getByText("Recent copilot runs")).toBeVisible();
  });
});
