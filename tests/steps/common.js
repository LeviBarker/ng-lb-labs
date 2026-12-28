const {Given, When, Then, Before, After} = require("@cucumber/cucumber");
const {chromium, expect} = require("@playwright/test");

let browser, page;

Before(async () => {
  browser = await chromium.launch();
  const context = await browser.newContext();
  page = await context.newPage();
});

After(async () => {
  await browser.close();
})

Given('the user navigates to the home page', async () => {
  await page.goto("http://localhost:4200");
});


Then('the user should see {string}', async (text) => {
  await expect(page.locator(`text="${text}"`)).toBeVisible();
});

Then('the user should see {int} route(s)/card(s)', async (number) => {

})

Then('the {string} card button should be disabled', async (title) => {
  const card = page.locator('mat-card', { hasText: title });
  await expect(card.locator('button')).toBeDisabled();
});

When('the user navigates to {string}', async (path) => {
  await page.goto(`http://localhost:4200${path}`);
});

Then('the user should be redirected to the home page', async () => {
  await expect(page).toHaveURL(/\/$/);
});

Then('the user should be on {string}', async (path) => {
  await expect(page).toHaveURL(new RegExp(`${path.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`));
});

Then('the toolbar should link to the GitHub repository', async () => {
  const link = page.locator('mat-toolbar a[aria-label="View source on GitHub"]');
  await expect(link).toBeVisible();
  await expect(link).toHaveAttribute('href', 'https://github.com/LeviBarker/ng-lb-labs');
});

Then('the page should have the Material back button', async () => {
  const backButton = page.locator('app-back-button a.lab-back-button');
  await expect(backButton).toBeVisible();
  await expect(backButton).toContainText('Back');
});

When('the user clicks the Material back button', async () => {
  await page.locator('app-back-button a.lab-back-button').click();
});

When('the user enters {string} in the date converter input', async (value) => {
  const input = page.locator('input[placeholder*="1700000000"]');
  await input.fill(value);
});

Then('the {string} font should be loaded', async (fontFamily) => {
  const preloadHref = await page
    .locator('link[rel="preload"][as="font"]')
    .first()
    .getAttribute('href');
  expect(preloadHref).toBe('/fonts/material-icons.woff2');

  const isLoaded = await page.evaluate(async (family) => {
    await document.fonts.ready;
    return [...document.fonts].some(
      (font) => font.family.replace(/['"]/g, '') === family && font.status === 'loaded'
    );
  }, fontFamily);

  expect(isLoaded).toBe(true);
});
