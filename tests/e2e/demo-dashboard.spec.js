import { test, expect } from '@playwright/test';
import { API_URL, enterDemoMode } from './helpers/demo.js';

test.describe('Demo workspace, plan switching & navigation', () => {
  test('loads real user creations on the dashboard', async ({ page }) => {
    const creationsResponse = page.waitForResponse(
      (res) => res.url().startsWith(`${API_URL}/api/user/get-user-creations`) && res.request().method() === 'GET'
    );

    await enterDemoMode(page, 'free');
    const response = await creationsResponse;
    expect(response.ok()).toBeTruthy();

    const payload = await response.json();
    expect(payload.success).toBe(true);
    expect(Array.isArray(payload.creations)).toBe(true);

    await expect(page.getByRole('heading', { name: /Welcome back/i })).toBeVisible();
    await expect(page.getByText('Total Creations')).toBeVisible();
    await expect(page.getByText('Active Plan')).toBeVisible();
    await expect(page.getByText('This Month')).toBeVisible();
    await expect(page.getByText('Recent Creations')).toBeVisible();
  });

  test('toggles demo plan between Free and Premium and persists across reload', async ({ page }) => {
    await enterDemoMode(page, 'free');

    await expect(page.getByRole('button', { name: /Free Plan/i })).toBeVisible();
    await expect(page.locator('h2', { hasText: /^Free$/ })).toBeVisible();

    // Switch to Premium via top navbar button
    await page.getByRole('button', { name: /Free Plan/i }).click();
    await expect(page.getByRole('button', { name: /Premium Plan/i })).toBeVisible();
    await expect(page.locator('h2', { hasText: /^Premium$/ })).toBeVisible();
    expect(await page.evaluate(() => localStorage.getItem('demoPlan'))).toBe('premium');

    // Reload and verify persistence
    await page.reload();
    await expect(page.getByRole('button', { name: /Premium Plan/i })).toBeVisible();
    await expect(page.locator('h2', { hasText: /^Premium$/ })).toBeVisible();

    // Switch back to Free via sidebar plan toggle
    await page.getByText(/Premium Plan \(Switch\)/i).click();
    await expect(page.getByRole('button', { name: /Free Plan/i })).toBeVisible();
    expect(await page.evaluate(() => localStorage.getItem('demoPlan'))).toBe('free');
  });

  test('navigates across all AI tool sidebar routes without errors', async ({ page }) => {
    const pageErrors = [];
    page.on('pageerror', (err) => pageErrors.push(err.message));

    await enterDemoMode(page, 'free');

    const routes = [
      { label: 'Write Article', url: /\/ai\/write-article$/, heading: 'Article Configuration' },
      { label: 'Blog Titles', url: /\/ai\/blog-titles$/, heading: 'AI Title Generation' },
      { label: 'Generate Images', url: /\/ai\/generate-images$/, heading: 'AI Image Generator' },
      { label: 'Remove Background', url: /\/ai\/remove-background$/, heading: 'Background Removal' },
      { label: 'Remove Object', url: /\/ai\/remove-object$/, heading: 'Object Removal' },
      { label: 'Review Resume', url: /\/ai\/review-resume$/, heading: 'Resume Review' },
      { label: 'Community', url: /\/ai\/community$/, heading: 'Creations' },
      { label: 'Dashboard', url: /\/ai$/, heading: /Welcome back/i },
    ];

    for (const route of routes) {
      await page.getByRole('link', { name: route.label }).click();
      await expect(page).toHaveURL(route.url);
      await expect(page.getByRole('heading', { name: route.heading })).toBeVisible();
    }

    expect(pageErrors).toEqual([]);
  });
});
