import { test, expect } from '@playwright/test';
import { API_URL, enterDemoMode } from './helpers/demo.js';

test.describe('Community gallery (real backend)', () => {
  test('displays published creations and toggles like state cleanly', async ({ page }) => {
    await enterDemoMode(page, 'free');

    const listResponsePromise = page.waitForResponse(
      (res) => res.url().startsWith(`${API_URL}/api/user/get-published-creations`) && res.request().method() === 'GET'
    );
    await page.getByRole('link', { name: 'Community' }).click();
    await expect(page).toHaveURL(/\/ai\/community$/);

    const listResponse = await listResponsePromise;
    expect(listResponse.ok()).toBeTruthy();
    const listData = await listResponse.json();
    expect(listData.success).toBe(true);
    expect(listData.creations.length).toBeGreaterThan(0);

    const firstCard = page.locator('.grid > div').first();
    await expect(firstCard.locator('img')).toBeVisible();

    const countLocator = firstCard.locator('div.flex.gap-1 p');
    const heartIcon = firstCard.locator('div.flex.gap-1 svg');
    const initialCount = Number((await countLocator.textContent())?.trim());

    // Toggle like on real backend
    const likeResponsePromise = page.waitForResponse(
      (res) => res.url().startsWith(`${API_URL}/api/user/toggle-like-creation`) && res.request().method() === 'POST'
    );
    await heartIcon.click();

    const likeResponse = await likeResponsePromise;
    expect(likeResponse.ok()).toBeTruthy();
    const likeData = await likeResponse.json();
    expect(likeData.success).toBe(true);
    expect(['Creation Liked', 'Creation Unliked']).toContain(likeData.message);

    const expectedAfterFirstToggle =
      likeData.message === 'Creation Liked' ? initialCount + 1 : initialCount - 1;
    await expect(countLocator).toHaveText(String(expectedAfterFirstToggle));
    await expect(page.getByText(likeData.message)).toBeVisible();

    // Toggle back to restore original store state
    const restoreResponsePromise = page.waitForResponse(
      (res) => res.url().startsWith(`${API_URL}/api/user/toggle-like-creation`) && res.request().method() === 'POST'
    );
    await heartIcon.click();

    const restoreResponse = await restoreResponsePromise;
    expect(restoreResponse.ok()).toBeTruthy();
    await expect(countLocator).toHaveText(String(initialCount));
  });
});
