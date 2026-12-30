import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, expect, test } from 'vitest';

import { ThemeSwitcher } from '@/components/theme-switcher';
import { THEME_KEY } from '@/lib/theme';

const root = document.documentElement;
const openMenu = () =>
  userEvent.click(screen.getByRole('button', { name: /^Theme/ }));
const checkedOption = async () =>
  (await screen.findByRole('menuitemradio', { checked: true })).textContent;

beforeEach(() => {
  localStorage.clear();
  delete root.dataset.theme;
});

test('uses the default theme until one is chosen', async () => {
  render(<ThemeSwitcher />);
  await openMenu();
  expect(await checkedOption()).toContain('Default');
});

test.each(['Light', 'Dark', 'Default'])(
  'applies and saves %s',
  async (label) => {
    render(<ThemeSwitcher />);
    await openMenu();
    await userEvent.click(
      await screen.findByRole('menuitemradio', { name: new RegExp(label) }),
    );
    expect(root.dataset.theme).toBe(label.toLowerCase());
    expect(localStorage.getItem(THEME_KEY)).toBe(label.toLowerCase());
  },
);

test('opens with the saved theme', async () => {
  localStorage.setItem(THEME_KEY, 'dark');
  render(<ThemeSwitcher />);
  expect(root.dataset.theme).toBe('dark');
  await openMenu();
  expect(await checkedOption()).toBe('Dark');
});

test('treats an unknown saved value as the default theme', async () => {
  localStorage.setItem(THEME_KEY, 'purple');
  render(<ThemeSwitcher />);
  await openMenu();
  expect(await checkedOption()).toContain('Default');
});

test('follows a change made in another tab', () => {
  render(<ThemeSwitcher />);
  localStorage.setItem(THEME_KEY, 'dark');
  window.dispatchEvent(new StorageEvent('storage', { key: THEME_KEY }));
  expect(root.dataset.theme).toBe('dark');
});
