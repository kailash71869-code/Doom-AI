import { test, expect } from '@playwright/test';
import { API_URL } from './helpers/demo.js';

test.describe('Landing page & Demo entry', () => {
  test('renders key sections on the home page', async ({ page }) => {
    await page.goto('/');

    await expect(page.getByRole('heading', { name: /Create amazing content/i })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Start creating now' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Watch Demo' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Powerful AI tools' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Choose Your Plan' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Subscribe to our newsletter' })).toBeVisible();
  });

  test('opens and cancels newsletter feedback modal without sending email', async ({ page }) => {
    await page.goto('/');

    const emailInput = page.getByPlaceholder('Enter your email');
    await emailInput.fill('playwright-e2e@example.com');
    await page.getByRole('button', { name: 'Subscribe' }).click();

    await expect(page.getByRole('heading', { name: 'Send Feedback or Report a Bug' })).toBeVisible();
    await expect(page.getByText('playwright-e2e@example.com')).toBeVisible();

    await page.getByRole('button', { name: 'Cancel' }).click();
    await expect(page.getByRole('heading', { name: 'Send Feedback or Report a Bug' })).toBeHidden();
  });

  test('submits newsletter feedback when no email credentials are active', async ({ page }) => {
    // Only hit the real subscribe endpoint when explicitly enabled to avoid sending real Gmail messages.
    test.skip(
      process.env.RUN_LIVE_EMAIL !== 'true',
      'Set RUN_LIVE_EMAIL=true to test live POST /api/public/subscribe (prevents sending real email)'
    );

    await page.goto('/');
    await page.getByPlaceholder('Enter your email').fill('playwright-e2e@example.com');
    await page.getByRole('button', { name: 'Subscribe' }).click();
    await page.getByPlaceholder(/Describe any changes/i).fill('Automated Playwright E2E check');

    const responsePromise = page.waitForResponse(
      (res) => res.url().startsWith(`${API_URL}/api/public/subscribe`) && res.request().method() === 'POST'
    );
    await page.getByRole('button', { name: 'Send & Subscribe' }).click();

    const response = await responsePromise;
    expect(response.ok()).toBeTruthy();
    const json = await response.json();
    expect(json.success).toBe(true);
    await expect(page.getByText(/Subscribed & message sent successfully/i)).toBeVisible();
  });

  test('Watch Demo button enables demo mode and opens dashboard', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('button', { name: 'Watch Demo' }).click();

    await expect(page).toHaveURL(/\/ai$/);
    await expect(page.getByText('Demo Mode')).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Demo User' }).first()).toBeVisible();

    const demoMode = await page.evaluate(() => localStorage.getItem('demoMode'));
    expect(demoMode).toBe('true');
  });

  test('/demo route redirects to /ai with demo mode enabled', async ({ page }) => {
    await page.goto('/demo');

    await expect(page).toHaveURL(/\/ai$/);
    await expect(page.getByText('Demo Mode')).toBeVisible();
  });

  test('Exit Demo clears demo mode and returns to landing page', async ({ page }) => {
    await page.goto('/demo');
    await expect(page).toHaveURL(/\/ai$/);

    await page.getByRole('button', { name: 'Exit Demo' }).click();
    await expect(page).toHaveURL(/\/$/);

    const demoMode = await page.evaluate(() => localStorage.getItem('demoMode'));
    expect(demoMode).toBeNull();
  });

  test('visiting /ai without demo mode or login does not show Demo Mode workspace', async ({ page }) => {
    await page.goto('/');
    await page.evaluate(() => localStorage.clear());
    await page.goto('/ai');

    await expect(page.getByText('Demo Mode')).toHaveCount(0);
    await expect(page.getByText('Demo User')).toHaveCount(0);
  });
});
