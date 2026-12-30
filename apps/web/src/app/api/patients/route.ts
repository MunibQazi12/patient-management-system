import { forwardToApi } from '@/lib/api-server';

export const GET = (request: Request) => forwardToApi(request, '/patients');
