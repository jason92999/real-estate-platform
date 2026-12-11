
import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

async function mockApi(page: Page) {
  await page.route('**/api/properties', async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify([
        {
          id: 'test-property-1',
          title: 'Sample Pasadena Home',
          price: 750000,
          bedrooms: 3,
          bathrooms: 2,
          squareFeet: 1800,
          imageUrl: 'https://example.com/property.jpg',
          imageAlt: 'Sample property',
          propertyType: 'single-family',
          address: {
            street: '123 Test Street',
            city: 'Pasadena',
            state: 'CA',
            zipCode: '91101',
          },
        },
      ]),
    });
  });

  await page.route('**/api/sponsors', async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        id: 'test-sponsor-1',
        businessName: 'Test Sponsor',
        headline: 'Sample sponsor promotion',
        ctaText: 'Learn More',
        targetUrl: 'https://example.com',
        logoUrl: 'https://example.com/logo.png',
        logoAlt: 'Test sponsor logo',
      }),
    });
  });

  await page.route('**/api/sponsors/test-sponsor-1/clicks', async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({ totalClicks: 0 }),
    });
  });
}

test.describe('Accessibility & Keyboard Compliance Gate', () => {
  test('should have zero WCAG 2.1 AA violations on the main listing page', async ({ page }) => {
    await mockApi(page);
    await page.goto('http://localhost:8080');

    await expect(page.locator('article').first()).toBeVisible();

    const accessibilityScanResults = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
      .analyze();

    expect(accessibilityScanResults.violations).toEqual([]);
  });

  test('should allow keyboard navigation across filters, sponsor banner, and property cards', async ({ page }) => {
    await mockApi(page);
    await page.goto('http://localhost:8080');

    await expect(page.locator('.property-card').first()).toBeVisible();

    await page.keyboard.press('Tab');
    await expect(page.locator('.brand')).toBeFocused();

    await page.keyboard.press('Tab');
    await expect(page.locator('nav a').first()).toBeFocused();

    await page.keyboard.press('Tab');
    await expect(page.locator('nav a').nth(1)).toBeFocused();

    await page.keyboard.press('Tab');
    await expect(page.locator('nav a').nth(2)).toBeFocused();

    await page.keyboard.press('Tab');
    await expect(page.locator('#search')).toBeFocused();

    await page.keyboard.press('Tab');
    await expect(page.locator('#min-price')).toBeFocused();

    await page.keyboard.press('Tab');
    await expect(page.locator('#property-type')).toBeFocused();

    const sponsorLink = page.locator('aside a');
    await expect(sponsorLink).toBeVisible();
    await sponsorLink.focus();
    await expect(sponsorLink).toBeFocused();

    const favoriteButton = page
      .locator('.property-card .favorite-button')
      .first();

    await expect(favoriteButton).toBeVisible();
    await favoriteButton.focus();
    await expect(favoriteButton).toBeFocused();
  });
});
