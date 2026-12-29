import { expect, test, type Locator } from '@playwright/test';

const valueOf = async (meter: Locator) => Number(await meter.getAttribute('aria-valuenow'));

test('the built app can be played', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text());
  });

  await page.goto('/');
  const tankHealth = page.getByRole('meter', { name: 'Tank health' });
  const mana = page.getByRole('meter', { name: 'Mana' });
  await page.getByRole('button', { name: 'Start' }).click();

  const tank = page.locator('.party-frame', { hasText: 'Tank' });
  await tank.click();
  await expect(tank).toHaveAttribute('aria-pressed', 'true');

  // Wait for enough damage that the whole of an instant heal can be seen.
  await expect.poll(() => valueOf(tankHealth), { timeout: 15_000 }).toBeLessThanOrEqual(850);
  const healthBefore = await valueOf(tankHealth);
  const manaBefore = await valueOf(mana);
  await page.keyboard.press('3'); // Mend, the instant heal

  await expect.poll(() => valueOf(tankHealth)).toBeGreaterThan(healthBefore);
  await expect.poll(() => valueOf(mana)).toBeLessThan(manaBefore);

  await page.getByRole('button', { name: 'Restart' }).click();
  await expect(tankHealth).toHaveAttribute('aria-valuenow', '1000');
  await expect(mana).toHaveAttribute('aria-valuenow', '500');

  expect(errors).toEqual([]);
});
