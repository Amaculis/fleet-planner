import { test, expect } from "@playwright/test";

// lx-ui ships every built-in text in Latvian only (icon titles, "show password", the
// accessibility page, toolbar menus...). Each component has to be given translations
// (src/i18n/index.js, hooks/*Texts.js); one that is missed shows Latvian to English and
// Russian users, mostly in screen-reader text nobody sees. So this reads every page in
// English and Russian, including attributes, and fails on anything Latvian.
//
// Known gap: the hidden date-format hint of LxDateTimePicker stays Latvian — the
// component ignores `texts.dateFormatMessage` (checked against 2.3.12). Remove the
// exception below once lx-ui honours it.
test.skip(!process.env.E2E_ADMIN_EMAIL, "E2E_ADMIN_EMAIL not set");

const PAGES = [
  "", "timeline", "trips", "trips/new", "buses", "buses/new", "drivers", "drivers/new",
  "clients", "clients/new", "users", "users/new", "statistics", "accessibility",
];
const LATVIAN = /[āēīūšžņķļčģĀĒĪŪŠŽŅĶĻČĢ]|Piktogramma/;
const KNOWN = /^Datuma formāts ir diena, mēnesis, gads, atdalīts ar punktu$/;
// Data, not interface: the seeded trips are Latvian routes ("Rīga → Cēsis").
const DATA = /Rīga|Cēsis|→/;

for (const locale of ["en", "ru"]) {
  test(`no Latvian leaks through lx-ui in ${locale}`, async ({ page }) => {
    test.setTimeout(120_000);
    await page.addInitScript((value) => localStorage.setItem("bus-fleet-locale", value), locale);

    const leaks = [];
    for (const path of PAGES) {
      await page.goto(`/app/${path}`);
      await page.waitForLoadState("networkidle");
      const found = await page.evaluate((source) => {
        const re = new RegExp(source);
        const out = new Set();
        const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
        while (walker.nextNode()) {
          const text = walker.currentNode.textContent.trim();
          if (text && re.test(text)) out.add(text.slice(0, 100));
        }
        document.querySelectorAll("*").forEach((el) => {
          for (const attr of ["aria-label", "title", "placeholder", "alt"]) {
            const value = el.getAttribute(attr);
            if (value && re.test(value)) out.add(`${attr}: ${value.slice(0, 100)}`);
          }
        });
        return [...out];
      }, LATVIAN.source);
      for (const text of found) if (!KNOWN.test(text) && !DATA.test(text)) leaks.push(`/app/${path}: ${text}`);
    }

    expect(leaks, `Latvian text in the ${locale} interface:\n${leaks.join("\n")}`).toEqual([]);
  });
}
