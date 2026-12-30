'use client';

import { Toaster as Sonner } from 'sonner';

export function Toaster() {
  return (
    <Sonner
      theme="light"
      closeButton
      toastOptions={{
        style: {
          fontFamily: 'inherit',
          background: 'var(--popover)',
          color: 'var(--popover-foreground)',
          borderColor: 'var(--border)',
          borderRadius: 'var(--radius)',
        },
        classNames: {
          title: 'type-label',
          success: '[&_[data-icon]]:text-success',
          error: '[&_[data-icon]]:text-destructive',
        },
      }}
    />
  );
}
