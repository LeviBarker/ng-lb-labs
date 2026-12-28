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

