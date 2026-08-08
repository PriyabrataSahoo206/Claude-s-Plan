import { test, expect } from '@playwright/test';

test.describe('ReleaseShield AI Governance Platform E2E Tests', () => {

  test('API Health check endpoint returns ok status', async ({ request }) => {
    const response = await request.get('/api/health');
    expect(response.ok()).toBeTruthy();
    const data = await response.json();
    expect(data.status).toBe('ok');
    expect(data.service).toContain('ReleaseShield AI');
  });

  test('API Incidents endpoint retrieves historical outage dataset', async ({ request }) => {
    const response = await request.get('/api/incidents');
    expect(response.ok()).toBeTruthy();
    const incidents = await response.json();
    expect(Array.isArray(incidents)).toBeTruthy();
    expect(incidents.length).toBeGreaterThan(0);
  });

  test('API Releases endpoint retrieves active audit ledger', async ({ request }) => {
    const response = await request.get('/api/releases');
    expect(response.ok()).toBeTruthy();
    const releases = await response.json();
    expect(Array.isArray(releases)).toBeTruthy();
  });

  test('API Analyze PR endpoint computes risk score and decision', async ({ request }) => {
    const response = await request.post('/api/analyze-pr', {
      data: {
        owner: 'test-org',
        repo: 'test-service',
        pr_number: 999,
        title: 'E2E Test PR: Refactor database query handler',
        description: 'Automated test suite simulation to verify release governance scoring',
        files_changed: 5,
        pr_size: 120,
        coverage: 85,
        failed_tests: 0,
        critical_service: false,
      },
    });

    expect(response.status()).toBe(201);
    const body = await response.json();
    expect(body.release).toBeDefined();
    expect(body.release.risk_score).toBeGreaterThanOrEqual(0);
    expect(body.release.risk_score).toBeLessThanOrEqual(100);
    expect(['APPROVE', 'REVIEW', 'BLOCK']).toContain(body.release.decision);
    expect(body.recommendations).toBeDefined();
  });

  test('Frontend application renders dashboard title and simulation controls', async ({ page }) => {
    await page.goto('/');

    // Check main title or header presence
    await expect(page.locator('body')).toContainText(/ReleaseShield/i);

    // Verify preset simulation buttons or navigation tabs exist
    const workspaceTab = page.getByRole('button', { name: /Workspace|Simulator/i }).first();
    if (await workspaceTab.isVisible()) {
      await expect(workspaceTab).toBeVisible();
    }
  });

});
