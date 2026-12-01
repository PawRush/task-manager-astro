import type { APIRoute } from 'astro';
import { eq } from 'drizzle-orm';
import { db } from '../../../db';
import { users } from '../../../db/schema';
import { createSession, hashPassword, readCredentials } from '../../../lib/auth';
import { jsonError } from '../../../lib/http';

export const POST: APIRoute = async (context) => {
  const { email, password } = await readCredentials(context.request);
  if (!/^\S+@\S+\.\S+$/.test(email)) return jsonError(400, 'Enter a valid email address.');
  if (password.length < 8) return jsonError(400, 'Password must be at least 8 characters.');

  const [existing] = await db.select({ id: users.id }).from(users).where(eq(users.email, email));
  if (existing) return jsonError(409, 'An account with this email already exists.');

  const [user] = await db
    .insert(users)
    .values({ email, passwordHash: await hashPassword(password) })
    .returning({ id: users.id, email: users.email });
  await createSession(context, user.id);
  return Response.json({ user }, { status: 201 });
};
