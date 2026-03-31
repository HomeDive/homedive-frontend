import { expect, test } from '@playwright/test';

const SOCIAL_BUTTERFLY_QUERY =
  'I want to rent somewhere with great bars, live music and good transport links';

test('search flow works with mocked backend APIs', async ({ page }) => {
  await page.route('**/api/extract-features', async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        extractedFeatures: {
          extracted_features: ['med_house_price_24£'],
        },
      }),
    });
  });

  await page.route('**/api/search', async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        searchId: 'search-e2e-1',
        resultsSummary: 'Mock summary',
        results: [
          {
            constituencyCode: 'E14001334',
            sampleFeatures: [
              {
                featureKey: 'distance_from_airport_km',
                raw: 4.1,
                bucket: 'Great',
              },
            ],
          },
        ],
      }),
    });
  });

  await page.goto('/');
  await page.getByText('Need inspiration?').click();
  await page
    .getByText('Explore one of our curated searches below. Feel free to edit!')
    .waitFor();
  await page.getByRole('link', { name: 'Social Butterfly' }).click();

  await expect(page.locator('textarea.search-input')).toHaveValue(
    SOCIAL_BUTTERFLY_QUERY,
  );
  await expect(page.locator('.submit-search-button.active')).toBeVisible();
});
