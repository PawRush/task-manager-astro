import type { APIRoute } from 'astro';
import { eq } from 'drizzle-orm';
import { db } from '../../../db';
import { users } from '../../../db/schema';
import { createSession, readCredentials, verifyPassword } from '../../../lib/auth';
import { jsonError } from '../../../lib/http';

export const POST: APIRoute = async (context) => {
  const { email, password } = await readCredentials(context.request);
  const [user] = await db.select().from(users).where(eq(users.email, email));
  if (!user || !(await verifyPassword(password, user.passwordHash))) {
    return jsonError(401, 'Incorrect email or password.');
  }
  await createSession(context, user.id);
  return Response.json({ user: { id: user.id, email: user.email } });
};
