import type { APIRoute } from 'astro';
import { destroySession } from '../../../lib/auth';

export const POST: APIRoute = async (context) => {
  await destroySession(context);
  return new Response(null, { status: 204 });
};
