'use client';

import { LogOut } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useState } from 'react';

import { Button } from '@/components/ui/button';
import { request } from '@/lib/api-client';

export function LogoutButton() {
  const router = useRouter();
  const [status, setStatus] = useState<'idle' | 'busy' | 'failed'>('idle');

  async function logOut() {
    setStatus('busy');
    try {
      await request('/logout', { method: 'POST' });
      router.replace('/login');
    } catch {
      setStatus('failed');
    }
  }

  return (
    <>
      {status === 'failed' && (
        <p role="alert" className="type-label text-destructive">
          Couldn&apos;t log out. Try again
        </p>
      )}
      <Button
        variant="outline"
        disabled={status === 'busy'}
        onClick={() => void logOut()}
      >
        <LogOut className="sm:hidden" aria-hidden />
        <span className="max-sm:sr-only">Log out</span>
      </Button>
    </>
  );
}
