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

Then('the {string} card should show a lock icon and sign-in hint', async (title) => {
  const card = page.locator('mat-card', { hasText: title });
  await expect(card.locator('mat-icon', { hasText: /^lock$/ })).toHaveCount(1);
  await expect(card.locator('button mat-icon')).toHaveText('lock');
  const hint = card.locator('.route-lock-hint');
  await expect(hint).toContainText('Sign in with Google to open');
  const fontStyle = await hint.evaluate((el) => getComputedStyle(el).fontStyle);
  expect(fontStyle).toBe('italic');
});

Then('the {string} card should not show a lock icon', async (title) => {
  const card = page.locator('mat-card', { hasText: title });
  await expect(card.locator('mat-icon', { hasText: /^lock$/ })).toHaveCount(0);
  await expect(card.locator('.route-lock-hint')).toHaveCount(0);
  await expect(card.locator('button mat-icon')).toHaveText('launch');
});

Then('each lab card should display a Material icon', async () => {
  const cards = page.locator('app-home mat-card');
  const count = await cards.count();
  expect(count).toBeGreaterThan(0);
  for (let i = 0; i < count; i++) {
    const card = cards.nth(i);
    const avatar = card.locator('mat-card-header [mat-card-avatar]');
    const icon = avatar.locator('mat-icon');
    const title = card.locator('mat-card-header [mat-card-title]');
    await expect(icon).toBeVisible();
    const iconText = (await icon.innerText()).trim();
    expect(iconText.length).toBeGreaterThan(0);
    const avatarBox = await avatar.boundingBox();
    const titleBox = await title.boundingBox();
    expect(avatarBox.x).toBeLessThan(titleBox.x);
  }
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

When('the user mocks weather API responses and requests zip {string}', async (zip) => {
  await page.route('https://api.zippopotam.us/us/*', async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        places: [
          {
            'place name': 'Burlington',
            'state abbreviation': 'VT',
            latitude: '44.48',
            longitude: '-73.21',
          },
        ],
      }),
    });
  });

  await page.route('https://api.open-meteo.com/v1/forecast*', async (route) => {
    const times = Array.from({ length: 24 }, (_, h) => `2026-12-30T${String(h).padStart(2, '0')}:00`);
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        timezone: 'America/New_York',
        current: {
          temperature_2m: 22,
          apparent_temperature: 14,
          relative_humidity_2m: 58,
          wind_speed_10m: 9,
          wind_gusts_10m: 14,
          surface_pressure: 1018,
          weather_code: 3,
        },
        hourly: {
          time: times,
          temperature_2m: times.map((_, h) => (h >= 12 && h <= 15 ? 28 : 20)),
          apparent_temperature: times.map((_, h) => (h >= 12 && h <= 15 ? 22 : 12)),
          relative_humidity_2m: times.map(() => 58),
          wind_speed_10m: times.map(() => 9),
          wind_gusts_10m: times.map(() => 14),
          weather_code: times.map(() => 3),
        },
        daily: {
          temperature_2m_max: [28],
          temperature_2m_min: [18],
          sunrise: ['2026-12-30T07:25'],
          sunset: ['2026-12-30T16:20'],
        },
      }),
    });
  });

  await page.locator('input[name="zipCode"]').fill(zip);
  await page.locator('button[type="submit"][aria-label="Get Guidance"]').click();
});

When('the user navigates to the home page with system color scheme {string}', async (scheme) => {
  await page.emulateMedia({ colorScheme: scheme });
  await page.goto("http://localhost:4200");
});

Then('the toolbar should not contain the text {string}', async (text) => {
  const toolbarText = await page.locator('mat-toolbar').innerText();
  expect(toolbarText.toLowerCase()).not.toContain(text.toLowerCase());
});

Then('the document color scheme should be {string}', async (expectedScheme) => {
  const hasLight = await page.locator('html').evaluate((el) => el.classList.contains('light-theme'));
  const hasDark = await page.locator('html').evaluate((el) => el.classList.contains('dark-theme'));
  if (hasLight) {
    expect(expectedScheme).toBe('light');
  } else if (hasDark) {
    expect(expectedScheme).toBe('dark');
  } else {
    const prefersDark = await page.evaluate(() => window.matchMedia('(prefers-color-scheme: dark)').matches);
    expect(prefersDark ? 'dark' : 'light').toBe(expectedScheme);
  }
  const computedColorScheme = await page.locator('html').evaluate((el) => getComputedStyle(el).colorScheme);
  expect(computedColorScheme).toContain(expectedScheme);
});

Then('the theme toggle button should have aria-label {string}', async (label) => {
  const button = page.locator('mat-toolbar button.theme-toggle');
  await expect(button).toBeVisible();
  await expect(button).toHaveAttribute('aria-label', label);
});

When('the user clicks the theme toggle button', async () => {
  await page.locator('mat-toolbar button.theme-toggle').click();
});

When('the user reloads the page', async () => {
  await page.reload();
});

Then('the page title should be {string}', async (expectedTitle) => {
  await expect(page).toHaveTitle(expectedTitle);
});

Then('the favicon should match the app icon', async () => {
  const svgHref = await page.locator('link[rel="icon"][type="image/svg+xml"]').getAttribute('href');
  expect(svgHref).toBe('icons/icon.svg');
  const icoHref = await page.locator('link[rel="icon"][type="image/x-icon"]').getAttribute('href');
  expect(icoHref).toBe('favicon.ico');
  const icoRes = await page.request.get('http://localhost:4200/favicon.ico');
  expect(icoRes.status()).toBe(200);
});

Then('the home container max-width should be {string}', async (expected) => {
  const maxWidth = await page.locator('app-home .home-container').evaluate((el) => getComputedStyle(el).maxWidth);
  expect(maxWidth).toBe(expected);
});

When('the user searches for {string} on the home page', async (query) => {
  await page.locator('input[aria-label="Search labs"]').fill(query);
});

Then('the user should see {int} lab card matching {string}', async (count, title) => {
  const cards = page.locator('app-home mat-card');
  await expect(cards).toHaveCount(count);
  await expect(cards.first()).toContainText(title);
});

When('the user clears the home search', async () => {
  await page.locator('button[aria-label="Clear search"]').click();
});

Then('the GitHub button should appear to the left of the theme toggle button', async () => {
  const githubBox = await page.locator('mat-toolbar a.github-link').boundingBox();
  const themeBox = await page.locator('mat-toolbar button.theme-toggle').boundingBox();
  expect(githubBox).not.toBeNull();
  expect(themeBox).not.toBeNull();
  expect(githubBox.x).toBeLessThan(themeBox.x);
});

When('the user creates a local note titled {string} with content {string}', async (title, content) => {
  await page.locator('input[aria-label="Note title"]').fill(title);
  await page.locator('textarea[aria-label="Note content"]').fill(content);
  await page.locator('button.save-button').click();
});

When('the user selects the {string} storage option in the note editor', async (label) => {
  await page.locator('mat-button-toggle-group[aria-label="Storage destination"] mat-button-toggle', { hasText: label }).click();
});

Then('the note save button should be disabled', async () => {
  await expect(page.locator('button.save-button')).toBeDisabled();
});

When('the user deletes the note titled {string}', async (title) => {
  await page.locator(`button[aria-label="Delete ${title}"]`).click();
});


