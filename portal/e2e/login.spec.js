import { test, expect } from "@playwright/test";
import { trackConsoleErrors, ADMIN_EMAIL, ADMIN_PASSWORD } from "./support.js";

// The sign-in page itself: first focus, inline validation, what a failed attempt does
// to the fields, the redirect back to where the user was going, and the languages.
// smoke.spec.js covers the happy path; this file covers everything around it.
//
// Wrong-password attempts use an address that does not exist, so they can never count
// against the admin account's own failed-login limit that the other specs depend on.
test.skip(!ADMIN_EMAIL || !ADMIN_PASSWORD, "E2E_ADMIN_EMAIL / E2E_ADMIN_PASSWORD not set");

test.use({ storageState: { cookies: [], origins: [] } });

const email = (page) => page.getByRole("textbox", { name: /email|e-pasts|эл\. почта/i });
const password = (page) => page.locator('input[type="password"]');
const submit = (page) => page.getByRole("button", { name: /sign in|pieteikties|войти/i });
const stranger = () => `nobody-${Date.now()}@example.com`;

test("the page loads cleanly, with the email field already focused", async ({ page }) => {
  const errors = trackConsoleErrors(page);
  const failed = [];
  page.on("response", (r) => {
    if (r.status() >= 400) failed.push(`${r.status()} ${r.url()}`);
  });
  await page.goto("/app/login");
  await page.waitForLoadState("networkidle");

  await expect(email(page)).toBeFocused();
  await expect(page.getByRole("heading", { level: 1, name: "Bus Fleet" })).toBeVisible();
  expect(errors, `console errors:\n${errors.join("\n")}`).toEqual([]);
  expect(failed, `failed requests:\n${failed.join("\n")}`).toEqual([]);
});

test("submitting an empty form explains what is missing and sends nothing", async ({ page }) => {
  let loginCalls = 0;
  page.on("request", (r) => {
    if (r.url().endsWith("/api/auth/login")) loginCalls += 1;
  });
  await page.goto("/app/login");

  await submit(page).click();

  await expect(page.getByText("This field is required.")).toHaveCount(2);
  await expect(email(page)).toBeFocused();
  expect(loginCalls, "no request should be made while the form is incomplete").toBe(0);
});

test("a malformed email is flagged and the cursor goes to the field that needs fixing", async ({ page }) => {
  await page.goto("/app/login");
  await email(page).fill("not-an-email");
  await password(page).fill("whatever-password");
  await submit(page).click();

  await expect(page.getByText("Enter a valid email address.")).toBeVisible();
  await expect(email(page)).toBeFocused();
});

test("a wrong password says so, clears the password and puts the cursor back in it", async ({ page }) => {
  await page.goto("/app/login");
  await email(page).fill(stranger());
  await password(page).fill("definitely-wrong-password");
  await submit(page).click();

  await expect(page.getByText("Incorrect email or password.")).toBeVisible();
  await expect(page.getByText("This field is required.")).toHaveCount(0);
  await expect(password(page)).toHaveValue("");
  await expect(password(page)).toBeFocused();
  // The address is kept: only the secret has to be typed again.
  await expect(email(page)).not.toHaveValue("");
});

test("Enter in the password field signs in", async ({ page }) => {
  await page.goto("/app/login");
  await email(page).fill(ADMIN_EMAIL);
  await password(page).fill(ADMIN_PASSWORD);
  await password(page).press("Enter");

  await page.waitForURL(/\/app\/(dashboard)?$/);
});

test("signing in returns the user to the page they were heading for", async ({ page }) => {
  await page.goto("/app/buses");
  await page.waitForURL(/\/app\/login/);

  await email(page).fill(ADMIN_EMAIL);
  await password(page).fill(ADMIN_PASSWORD);
  await submit(page).click();

  await page.waitForURL(/\/app\/buses$/);
});

test("an expired session explains why the user is back here", async ({ page }) => {
  await page.goto("/app/login?expired=1");
  await expect(page.getByText("Your session has expired. Please sign in again.")).toBeVisible();
});

test("the password can be revealed and hidden again", async ({ page }) => {
  await page.goto("/app/login");
  await password(page).fill("secret-value-123");

  await page.getByRole("button", { name: /show password/i }).click();
  await expect(page.locator("#login-password")).toHaveAttribute("type", "text");
  await expect(page.locator("#login-password")).toHaveValue("secret-value-123");

  await page.getByRole("button", { name: /hide password/i }).click();
  await expect(page.locator("#login-password")).toHaveAttribute("type", "password");
});

for (const [locale, heading] of [
  ["lv", "Pieteikties"],
  ["ru", "Войти"],
]) {
  test(`the page follows the saved language (${locale})`, async ({ page }) => {
    await page.addInitScript((value) => localStorage.setItem("bus-fleet-locale", value), locale);
    await page.goto("/app/login");

    await expect(submit(page)).toHaveText(heading);
    await expect(page.locator("html")).toHaveAttribute("lang", locale);
  });
}
