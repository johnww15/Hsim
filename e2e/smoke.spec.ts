import { expect, test, type Locator } from '@playwright/test';

const valueOf = async (meter: Locator) => Number(await meter.getAttribute('aria-valuenow'));

test('the built app can be played', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => {
    if (message.type() === 'error') {
      errors.push(message.text());
    }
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
  await page.keyboard.press('3'); // Instant Heal, the instant heal

  await expect.poll(() => valueOf(tankHealth)).toBeGreaterThan(healthBefore);
  await expect.poll(() => valueOf(mana)).toBeLessThan(manaBefore);

  await page.getByRole('button', { name: /^Pause/ }).click();
  await page.getByRole('button', { name: 'Restart' }).click();
  await expect(tankHealth).toHaveAttribute('aria-valuenow', '1000');
  await expect(mana).toHaveAttribute('aria-valuenow', '800');

  expect(errors).toEqual([]);
});

test('keys can be rebound with modifiers, and are remembered', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Settings' }).click();
  await page.getByRole('menuitem', { name: 'Key bindings' }).click();

  for (const modifier of ['Shift', 'Control', 'Alt']) {
    await page.getByRole('button', { name: /^Slot 3:/ }).click();
    await page.keyboard.press(`${modifier}+Digit1`);
    const shown = modifier === 'Control' ? 'Ctrl' : modifier;
    await expect(page.getByRole('button', { name: `Slot 3: ${shown}+1` })).toBeVisible();
  }

  await page.reload();
  await expect(page.getByRole('button', { name: /^Instant Heal, key Alt\+1,/ })).toBeVisible();
  await page.getByRole('button', { name: 'Start' }).click();
  await page.keyboard.press('F1');
  await expect(page.locator('.party-frame', { hasText: 'You' })).toHaveAttribute(
    'aria-pressed',
    'true',
  );
  await page.keyboard.press('Alt+Digit1');
  await expect(page.getByRole('button', { name: /^Instant Heal, key Alt\+1, \d+s/ })).toBeVisible();
});

test('the fight fits a 1280 by 720 window without scrolling', async ({ page }) => {
  await page.goto('/');
  const overflow = () =>
    page.evaluate(() => ({
      down: document.documentElement.scrollHeight - window.innerHeight,
      across: document.documentElement.scrollWidth - window.innerWidth,
    }));
  const fits = { down: 0, across: 0 };

  expect(await overflow()).toEqual(fits);
  await page.getByRole('button', { name: 'Start' }).click();
  await expect(page.getByRole('button', { name: /^Pause/ })).toBeVisible();
  expect(await overflow()).toEqual(fits);
});

test('the action bar is remembered, and W moves on the grid', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: /^Heal, key 1,/ }).click();
  await page.getByRole('menuitem', { name: 'Empty' }).click();
  await page.getByRole('button', { name: /^Empty slot, key =/ }).click();
  await page.getByRole('menuitem', { name: 'Heal', exact: true }).click();
  await page.reload();
  await expect(page.getByRole('button', { name: /^Heal, key =,/ })).toBeVisible();

  await page.getByRole('button', { name: 'Start' }).click();
  await page.keyboard.press('w');
  await expect(page.getByRole('img', { name: 'Your position: row 2, column 3' })).toBeVisible();
});

test('a switched-off attack stays off after a reload', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Settings' }).click();
  await page.getByRole('menuitem', { name: 'Mechanics' }).click();
  await page.getByRole('checkbox', { name: 'Inferno' }).click();
  await page.reload();

  await page.getByRole('button', { name: 'Settings' }).click();
  await page.getByRole('menuitem', { name: 'Mechanics' }).click();
  await expect(page.getByRole('checkbox', { name: 'Inferno' })).not.toBeChecked();
  await expect(page.getByRole('checkbox', { name: 'Crush' })).toBeChecked();
});

test('a chosen theme is kept after a reload', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Settings' }).click();
  await page.getByRole('menuitem', { name: /^Theme/ }).click();
  await page.getByRole('menuitemradio', { name: 'Meadow' }).click();
  await page.reload();

  await expect(page.locator('html')).toHaveAttribute('data-theme', 'meadow');
});
