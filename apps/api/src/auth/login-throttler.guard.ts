import { Injectable } from '@nestjs/common';
import { ThrottlerGuard } from '@nestjs/throttler';
import type { Request } from 'express';

/**
 * Limits login attempts per email. Not per IP address, because every login
 * arrives from the web server's address, so one attacker would block everyone.
 */
@Injectable()
export class LoginThrottlerGuard extends ThrottlerGuard {
  protected override getTracker(request: Request): Promise<string> {
    // Guards run before validation, so the body can still be anything.
    const { email } = (request.body ?? {}) as { email?: unknown };
    return Promise.resolve(
      typeof email === 'string' ? email.trim().toLowerCase() : 'no-email',
    );
  }
}
