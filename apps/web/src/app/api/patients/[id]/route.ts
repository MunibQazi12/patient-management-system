import { forwardToApi } from '@/lib/api-server';

async function forward(
  request: Request,
  { params }: RouteContext<'/api/patients/[id]'>,
) {
  const { id } = await params;
  return forwardToApi(request, `/patients/${encodeURIComponent(id)}`);
}

export { forward as DELETE, forward as GET, forward as PUT };
