'use client';

import type { CSSProperties } from 'react';
import { Toaster as Sonner } from 'sonner';

const COLOURS = {
  '--normal-bg': 'var(--popover)',
  '--normal-text': 'var(--popover-foreground)',
  '--normal-border': 'var(--border)',
  '--gray2': 'var(--muted)',
  '--gray5': 'var(--border)',
} as CSSProperties;

export function Toaster() {
  return (
    <Sonner
      theme="light"
      closeButton
      style={COLOURS}
      toastOptions={{
        style: { fontFamily: 'inherit', borderRadius: 'var(--radius)' },
        classNames: {
          title: 'type-label',
          success: '[&_[data-icon]]:text-success',
          error: '[&_[data-icon]]:text-destructive',
        },
      }}
    />
  );
}
