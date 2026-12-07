import { expect, test } from 'vitest';
import { render } from 'vitest-browser-react';
import { levelFor } from '../shared/domain';
import { LevelBar } from './components';

test('LevelBar shows the level, score and points to the next level', async () => {
  const screen = await render(<LevelBar score={0} info={levelFor(0)} />);
  await expect.element(screen.getByText('Beginner')).toBeVisible();
  await expect.element(screen.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '0');
  await expect.element(screen.getByText(/to next level/)).toBeVisible();
});
