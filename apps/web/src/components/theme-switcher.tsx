'use client';

import { Monitor, Moon, Sun } from 'lucide-react';
import { useLayoutEffect, useSyncExternalStore } from 'react';

import { Button } from '@/components/ui/button';
import { Dropdown } from '@/components/ui/dropdown';
import {
  applySavedTheme,
  chooseTheme,
  readTheme,
  type Theme,
  watchTheme,
} from '@/lib/theme';

const ICONS = { light: Sun, dark: Moon, default: Monitor };
const OPTIONS = [
  { value: 'light', label: 'Light', Icon: ICONS.light },
  { value: 'dark', label: 'Dark', Icon: ICONS.dark },
  {
    value: 'default',
    label: 'Default',
    hint: 'Same as your device',
    Icon: ICONS.default,
  },
] as const;

export function ThemeSwitcher() {
  const theme = useSyncExternalStore(
    watchTheme,
    readTheme,
    (): Theme => 'default',
  );
  const Icon = ICONS[theme];

  useLayoutEffect(() => {
    applySavedTheme();
    window.addEventListener('storage', applySavedTheme);
    return () => window.removeEventListener('storage', applySavedTheme);
  }, []);

  return (
    <Dropdown<Theme>
      label="Theme"
      value={theme}
      options={OPTIONS}
      onChange={chooseTheme}
      trigger={
        <Button variant="outline" size="icon" title="Theme">
          <Icon aria-hidden />
        </Button>
      }
    />
  );
}
