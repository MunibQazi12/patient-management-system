import { setTimeout as sleep } from 'node:timers/promises';

import {
  type CallHandler,
  type ExecutionContext,
  Injectable,
  type NestInterceptor,
  ServiceUnavailableException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { Observable } from 'rxjs';

import type { Env } from '../config/env.js';

@Injectable()
export class ChaosInterceptor implements NestInterceptor {
  constructor(private readonly config: ConfigService<Env, true>) {}

  async intercept(
    _: ExecutionContext,
    next: CallHandler,
  ): Promise<Observable<unknown>> {
    const maxDelay = this.config.get('CHAOS_MAX_DELAY_MS', { infer: true });
    const failureRate = this.config.get('CHAOS_FAILURE_RATE', { infer: true });

    if (maxDelay > 0) await sleep(Math.random() * maxDelay);
    if (Math.random() < failureRate) {
      throw new ServiceUnavailableException({
        code: 'SIMULATED_FAILURE',
        message: 'The service is temporarily unavailable. Please try again',
      });
    }
    return next.handle();
  }
}
