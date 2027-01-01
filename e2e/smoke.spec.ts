import { expect, test, type Locator, type Page } from '@playwright/test';

const valueOf = async (meter: Locator) => Number(await meter.getAttribute('aria-valuenow'));

/** Presses Start and waits out the count, as nothing can be done until it ends. */
async function startFight(page: Page) {
  await page.getByRole('button', { name: 'Start' }).click();
  await expect(page.getByRole('button', { name: /^Pause/ })).toBeEnabled();
}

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
  await startFight(page);

  const tank = page.locator('.group-frame', { hasText: 'Tank' });
  await tank.click();
  await expect(tank).toHaveAttribute('aria-pressed', 'true');

  // Wait for enough damage that the whole of an instant heal can be seen.
  await expect.poll(() => valueOf(tankHealth), { timeout: 15_000 }).toBeLessThanOrEqual(8500);
  const healthBefore = await valueOf(tankHealth);
  const manaBefore = await valueOf(mana);
  await page.keyboard.press('3'); // Instant Heal, the instant heal

  await expect.poll(() => valueOf(tankHealth)).toBeGreaterThan(healthBefore);
  await expect.poll(() => valueOf(mana)).toBeLessThan(manaBefore);

  await page.getByRole('button', { name: /^Pause/ }).click();
  await page.getByRole('button', { name: 'Restart' }).click();
  await expect(tankHealth).toHaveAttribute('aria-valuenow', '10000');
  await expect(mana).toHaveAttribute('aria-valuenow', '800');

  expect(errors).toEqual([]);
});

test('keys can be rebound with modifiers, and are remembered', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('tab', { name: 'Key bindings' }).click();

  for (const modifier of ['Shift', 'Control', 'Alt']) {
    await page.getByRole('button', { name: /^Slot 3:/ }).click();
    await page.keyboard.press(`${modifier}+Digit1`);
    const shown = modifier === 'Control' ? 'Ctrl' : modifier;
    await expect(page.getByRole('button', { name: `Slot 3: ${shown}+1` })).toBeVisible();
  }

  await page.reload();
  await expect(page.getByRole('button', { name: /^Instant Heal, key Alt\+1,/ })).toBeVisible();
  await startFight(page);
  await page.keyboard.press('F1');
  await expect(page.locator('.group-frame', { hasText: 'You' })).toHaveAttribute(
    'aria-pressed',
    'true',
  );
  await page.keyboard.press('Alt+Digit1');
  await expect(page.getByRole('button', { name: /^Instant Heal, key Alt\+1, \d+s/ })).toBeVisible();
});

test('nothing moves as a fight starts and pauses, centred in a tall window', async ({ page }) => {
  await page.setViewportSize({ width: 1920, height: 1200 });
  await page.goto('/');
  const title = (await page.locator('.title').boundingBox())!;
  const end = (await page.locator('.action-bar').boundingBox())!;
  const below = 1200 - (end.y + end.height);
  expect(Math.abs(title.y - below)).toBeLessThanOrEqual(2);
  const bar = page.locator('.action-bar');
  const before = (await bar.boundingBox())!.y;

  await startFight(page);
  await expect(page.getByRole('complementary', { name: 'Timeline' })).toBeVisible();

  expect((await bar.boundingBox())!.y).toBe(before);
  await expect(page.locator('.title')).toBeHidden();

  const clock = page.locator('.fight-status');
  const clockAt = (await clock.boundingBox())!.y;
  await page.getByRole('button', { name: 'Pause (Space)' }).click();
  await expect(page.getByRole('dialog', { name: 'Paused' })).toBeVisible();
  expect((await clock.boundingBox())!.y).toBe(clockAt);
});

test('a long ability name stays inside its square', async ({ page }) => {
  await page.setViewportSize({ width: 820, height: 720 });
  await page.goto('/');
  const square = page.locator('.ability').first();
  const name = square.locator('.ability-name');
  const before = (await square.boundingBox())!;

  await name.evaluate((el) => (el.textContent = 'Transubstantiation of the Grove'));

  const after = (await square.boundingBox())!;
  const words = (await name.boundingBox())!;
  expect(after).toEqual(before);
  expect(words.x).toBeGreaterThanOrEqual(after.x);
  expect(words.x + words.width).toBeLessThanOrEqual(after.x + after.width);
});

test('the tutorial keeps its keys and its aim after a stray click or a scroll', async ({
  page,
}) => {
  // Small enough to be drawn at three quarters and still scroll.
  await page.setViewportSize({ width: 1280, height: 500 });
  await page.goto('/');
  await page.getByRole('button', { name: 'Tutorial' }).click();
  await page.mouse.click(5, 300);
  await page.keyboard.press('ArrowRight');
  await expect(page.getByRole('dialog', { name: 'Choose your healer' })).toBeVisible();

  await page.mouse.wheel(0, 200);
  // How far the lit area's top is from the edge of what it points at.
  const drift = () =>
    page.evaluate(() => {
      const lit = document.querySelector('.tour-light')!.getBoundingClientRect();
      const target = document.querySelector('[data-tour="class-dots"]')!.getBoundingClientRect();
      return Math.round(lit.top - target.top);
    });
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(0);
  // Four pixels of the game, at three quarters.
  await expect.poll(drift).toBe(-3);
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
  await startFight(page);
  await expect(page.getByRole('button', { name: /^Pause/ })).toBeVisible();
  expect(await overflow()).toEqual(fits);
});

test('the action bar is remembered, and W moves on the grid', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: /^Heal, key 1,/ }).click();
  await page.getByRole('menuitem', { name: 'Empty' }).click();
  await page.getByRole('button', { name: /^Empty slot, key =/ }).click();
  await page.getByRole('menuitem', { name: /^Heal(, not on bar)?$/ }).click();
  await page.reload();
  await expect(page.getByRole('button', { name: /^Heal, key =,/ })).toBeVisible();

  await startFight(page);
  await page.keyboard.press('w');
  await expect(page.getByRole('img', { name: 'Your position: row 2, column 3' })).toBeVisible();
});

test('a switched-off attack stays off after a reload', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('tab', { name: 'Boss' }).click();
  await page.getByRole('checkbox', { name: 'Inferno' }).click();
  await page.reload();

  await page.getByRole('tab', { name: 'Boss' }).click();
  await expect(page.getByRole('checkbox', { name: 'Inferno' })).not.toBeChecked();
  await expect(page.getByRole('checkbox', { name: 'Crush' })).toBeChecked();
});

test('a chosen theme is kept after a reload', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('tab', { name: 'Options' }).click();
  await page.getByRole('combobox', { name: 'Colour theme' }).selectOption('minimal');
  await page.getByRole('combobox', { name: 'Bar theme' }).selectOption('steel');
  await page.reload();

  await expect(page.locator('html')).toHaveAttribute('data-theme', 'minimal');
  await expect(page.locator('html')).toHaveAttribute('data-bars', 'steel');
});

test('a window too small for the game draws it smaller, down to a limit', async ({ page }) => {
  const layout = () =>
    page.evaluate(() => {
      const slots = [...document.querySelectorAll('.ability')].map((el) =>
        el.getBoundingClientRect(),
      );
      return {
        rows: new Set(slots.map((slot) => slot.top)).size,
        slot: Math.round(slots[0]!.width),
        across: document.documentElement.scrollWidth,
        down: document.documentElement.scrollHeight,
      };
    });
  await page.setViewportSize({ width: 1088, height: 720 });
  await page.goto('/');
  const full = await layout();
  expect(full).toMatchObject({ rows: 1, across: 1088, down: 720 });

  // Too short for it, as a small laptop is: drawn at 5/6, with nothing to scroll.
  await page.setViewportSize({ width: 1280, height: 600 });
  await expect.poll(async () => (await layout()).down).toBe(600);
  expect((await layout()).slot).toBeLessThan(full.slot);

  // Far too small: no smaller than three quarters, and the page scrolls.
  await page.setViewportSize({ width: 500, height: 400 });
  await expect.poll(async () => (await layout()).slot).toBe(Math.round(full.slot * 0.75));
  const small = await layout();
  expect(small.rows).toBe(1);
  expect(small.across).toBeGreaterThan(500);
});

test('the grid sits in the middle of the screen', async ({ page }) => {
  await page.goto('/');
  await startFight(page);
  const offCentre = await page.locator('.dodge-grid').evaluate((grid) => {
    const { left, width } = grid.getBoundingClientRect();
    return left + width / 2 - document.documentElement.clientWidth / 2;
  });
  expect(Math.abs(offCentre)).toBeLessThan(1);
});
