'use client';

import {
  MutationCache,
  QueryCache,
  QueryClient,
  QueryClientProvider,
} from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import { type ReactNode, useState } from 'react';

import { ApiError } from '@/lib/api-error';

const MAX_RETRIES = 2;

export function QueryProvider({ children }: { children: ReactNode }) {
  const router = useRouter();
  const [queryClient] = useState(() => {
    const onError = (error: Error) => {
      if (error instanceof ApiError && error.body.statusCode === 401) {
        router.replace('/login?expired=1');
      }
    };
    return new QueryClient({
      queryCache: new QueryCache({ onError }),
      mutationCache: new MutationCache({ onError }),
      defaultOptions: {
        mutations: { networkMode: 'always' },
        queries: {
          networkMode: 'always',
          gcTime: 0,
          retry: (failures, error) =>
            error instanceof ApiError &&
            error.isTemporary &&
            failures < MAX_RETRIES,
          retryDelay: (failures) => 300 * 2 ** failures,
        },
      },
    });
  });

  return (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  );
}
