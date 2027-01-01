const API_PORT = process.env.E2E_API_PORT || '3100';
export const API_URL = process.env.E2E_API_URL || `http://127.0.0.1:${API_PORT}`;

export const demoHeaders = (plan = 'free') => ({
  'x-demo-mode': 'true',
  'x-demo-plan': plan,
});

export async function enterDemoMode(page, plan = 'free') {
  await page.goto('/');
  await page.evaluate((selectedPlan) => {
    localStorage.setItem('demoMode', 'true');
    localStorage.setItem('demoPlan', selectedPlan);
  }, plan);
  await page.goto('/ai');
  await page.getByText('Demo User').first().waitFor({ state: 'visible' });
}

// Minimal 1x1 transparent PNG image for multipart upload tests
export const SAMPLE_PNG_BUFFER = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=',
  'base64'
);

// Minimal PDF payload for multipart upload validation tests
export const SAMPLE_PDF_BUFFER = Buffer.from(
  '%PDF-1.4\n1 0 obj<<>>endobj\ntrailer<<>>\n%%EOF\n',
  'utf8'
);
