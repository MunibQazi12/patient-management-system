import type { ExecutionContext } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { lastValueFrom, of } from 'rxjs';

import type { Env } from '../config/env.js';
import { ChaosInterceptor } from './chaos.interceptor.js';

describe('ChaosInterceptor', () => {
  const run = (failureRate: number) => {
    const handle = vi.fn(() => of('done'));
    const interceptor = new ChaosInterceptor(
      new ConfigService<Env, true>({
        CHAOS_FAILURE_RATE: failureRate,
        CHAOS_MAX_DELAY_MS: 0,
      }),
    );
    const result = interceptor
      .intercept({} as ExecutionContext, { handle })
      .then((stream) => lastValueFrom(stream));
    return { handle, result };
  };

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('fails before the handler, so nothing is saved', async () => {
    vi.spyOn(Math, 'random').mockReturnValue(0.09);
    const { handle, result } = run(0.1);

    await expect(result).rejects.toMatchObject({ status: 503 });
    expect(handle).not.toHaveBeenCalled();
  });

  it('lets the other requests through', async () => {
    vi.spyOn(Math, 'random').mockReturnValue(0.1);
    const { result } = run(0.1);

    await expect(result).resolves.toBe('done');
  });

  it('never fails when switched off', async () => {
    vi.spyOn(Math, 'random').mockReturnValue(0);
    const { result } = run(0);

    await expect(result).resolves.toBe('done');
  });
});
