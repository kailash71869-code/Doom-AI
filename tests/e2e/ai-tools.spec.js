import { test, expect } from '@playwright/test';
import {
  API_URL,
  SAMPLE_PDF_BUFFER,
  SAMPLE_PNG_BUFFER,
  demoHeaders,
  enterDemoMode,
} from './helpers/demo.js';

test.describe('AI tools: validation, plan gating & API contracts', () => {
  test('API health check and validation contracts', async ({ request }) => {
    const health = await request.get(`${API_URL}/`);
    expect(health.ok()).toBeTruthy();
    expect(await health.text()).toContain('server is Live!');

    const notFound = await request.get(`${API_URL}/api/does-not-exist`, {
      headers: demoHeaders('free'),
    });
    expect(notFound.status()).toBe(404);
    const notFoundJson = await notFound.json();
    expect(notFoundJson.success).toBe(false);

    const emptyArticle = await request.post(`${API_URL}/api/ai/generate-article`, {
      headers: demoHeaders('free'),
      data: { prompt: '   ', length: 800 },
    });
    expect(await emptyArticle.json()).toEqual({
      success: false,
      message: 'Prompt is required',
    });

    const emptyTitle = await request.post(`${API_URL}/api/ai/generate-blog-title`, {
      headers: demoHeaders('free'),
      data: { prompt: '' },
    });
    expect(await emptyTitle.json()).toEqual({
      success: false,
      message: 'Prompt is required',
    });

    const missingLikeId = await request.post(`${API_URL}/api/user/toggle-like-creation`, {
      headers: demoHeaders('free'),
      data: {},
    });
    expect(await missingLikeId.json()).toEqual({
      success: false,
      message: 'Creation id is required',
    });
  });

  test('Write Article and Blog Titles interactive selectors work', async ({ page }) => {
    await enterDemoMode(page, 'free');

    await page.getByRole('link', { name: 'Write Article' }).click();
    const mediumOption = page.getByText('Medium (800-1200 words)');
    await mediumOption.click();
    await expect(mediumOption).toHaveClass(/bg-blue-100/);

    await page.getByRole('link', { name: 'Blog Titles' }).click();
    const techCategory = page.getByText('Technology', { exact: true });
    await techCategory.click();
    await expect(techCategory).toHaveClass(/bg-purple-50/);
  });

  test('Generate Images is gated behind Premium plan on Free demo', async ({ page }) => {
    await enterDemoMode(page, 'free');
    await page.getByRole('link', { name: 'Generate Images' }).click();

    await page.getByPlaceholder('Describe what you want to see in the image...').fill('A calm mountain lake');
    await page.getByText('Ghibli style').click();
    await page.locator('label').first().click();
    await expect(page.locator('input[type="checkbox"]')).toBeChecked();

    const responsePromise = page.waitForResponse(
      (res) => res.url().startsWith(`${API_URL}/api/ai/generate-image`) && res.request().method() === 'POST'
    );
    await page.getByRole('button', { name: 'Generate Image' }).click();

    const data = await (await responsePromise).json();
    expect(data.success).toBe(false);
    expect(data.message).toMatch(/premium/i);
    await expect(page.getByText(/premium/i).first()).toBeVisible();
  });

  test('Remove Background is gated behind Premium plan on Free demo', async ({ page }) => {
    await enterDemoMode(page, 'free');
    await page.getByRole('link', { name: 'Remove Background' }).click();

    await page.locator('input[type="file"]').setInputFiles({
      name: 'sample.png',
      mimeType: 'image/png',
      buffer: SAMPLE_PNG_BUFFER,
    });

    const responsePromise = page.waitForResponse(
      (res) => res.url().startsWith(`${API_URL}/api/ai/remove-image-background`) && res.request().method() === 'POST'
    );
    await page.getByRole('button', { name: 'Remove Background' }).click();

    const data = await (await responsePromise).json();
    expect(data.success).toBe(false);
    expect(data.message).toMatch(/premium/i);
    await expect(page.getByText(/only avaiable for premium subscriptions|premium/i).first()).toBeVisible();
  });

  test('Remove Object validates single object name and enforces Premium plan', async ({ page }) => {
    await enterDemoMode(page, 'free');
    await page.getByRole('link', { name: 'Remove Object' }).click();

    await page.locator('input[type="file"]').setInputFiles({
      name: 'sample.png',
      mimeType: 'image/png',
      buffer: SAMPLE_PNG_BUFFER,
    });

    // Multi-word input is blocked client-side before calling the API
    await page.getByPlaceholder(/watch or spoon/i).fill('red car');
    await page.getByRole('button', { name: 'Remove Object' }).click();
    await expect(page.getByText('Please enter only one object name')).toBeVisible();

    // Single-word input reaches real backend and is blocked for Free plan
    await page.getByPlaceholder(/watch or spoon/i).fill('watch');
    const responsePromise = page.waitForResponse(
      (res) => res.url().startsWith(`${API_URL}/api/ai/remove-image-object`) && res.request().method() === 'POST'
    );
    await page.getByRole('button', { name: 'Remove Object' }).click();

    const data = await (await responsePromise).json();
    expect(data.success).toBe(false);
    expect(data.message).toMatch(/premium/i);
  });

  test('Review Resume is gated behind Premium plan on Free demo', async ({ page }) => {
    await enterDemoMode(page, 'free');
    await page.getByRole('link', { name: 'Review Resume' }).click();

    await page.locator('input[type="file"]').setInputFiles({
      name: 'resume.pdf',
      mimeType: 'application/pdf',
      buffer: SAMPLE_PDF_BUFFER,
    });

    const responsePromise = page.waitForResponse(
      (res) => res.url().startsWith(`${API_URL}/api/ai/resume-review`) && res.request().method() === 'POST'
    );
    await page.getByRole('button', { name: 'Review Resume' }).click();

    const data = await (await responsePromise).json();
    expect(data.success).toBe(false);
    expect(data.message).toMatch(/premium/i);
  });

  test('optional live Gemini article generation persists to dashboard', async ({ page }) => {
    test.skip(
      process.env.RUN_LIVE_AI !== 'true',
      'Set RUN_LIVE_AI=true to run live Gemini generation tests'
    );

    const uniqueTopic = `Playwright E2E check ${Date.now()}`;
    await enterDemoMode(page, 'free');
    await page.getByRole('link', { name: 'Write Article' }).click();

    await page.getByPlaceholder('The future of artifical intelligence is...').fill(uniqueTopic);
    const responsePromise = page.waitForResponse(
      (res) => res.url().startsWith(`${API_URL}/api/ai/generate-article`) && res.request().method() === 'POST'
    );
    await page.getByRole('button', { name: 'Generate Article' }).click();

    const data = await (await responsePromise).json();
    expect(data.success).toBe(true);
    expect(data.content.length).toBeGreaterThan(20);

    await page.getByRole('link', { name: 'Dashboard' }).click();
    await expect(page.getByText(uniqueTopic)).toBeVisible();
  });
});
