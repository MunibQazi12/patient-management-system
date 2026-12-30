import { forwardToApi } from '@/lib/api-server';

const forward = (request: Request) => forwardToApi(request, '/patients');

export { forward as GET, forward as POST };
