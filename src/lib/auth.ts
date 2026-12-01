import type { APIContext } from 'astro';
import { and, eq, gt } from 'drizzle-orm';
import { db } from '../db';
import { sessions, users } from '../db/schema';
import { readJson } from './http';

const SESSION_COOKIE = 'session';
const SESSION_TTL_MS = 30 * 24 * 60 * 60 * 1000;
// The most iterations the Workers runtime allows for PBKDF2.
const PBKDF2_ITERATIONS = 100_000;

const encoder = new TextEncoder();

const toHex = (bytes: Uint8Array) =>
  Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('');

const fromHex = (hex: string) =>
  Uint8Array.from(hex.match(/../g) ?? [], (byte) => Number.parseInt(byte, 16));

async function pbkdf2(password: string, salt: Uint8Array<ArrayBuffer>) {
  const key = await crypto.subtle.importKey('raw', encoder.encode(password), 'PBKDF2', false, [
    'deriveBits',
  ]);
  const bits = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', hash: 'SHA-256', salt, iterations: PBKDF2_ITERATIONS },
    key,
    256,
  );
  return new Uint8Array(bits);
}

export async function hashPassword(password: string) {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  return `${toHex(salt)}:${toHex(await pbkdf2(password, salt))}`;
}

export async function verifyPassword(password: string, stored: string) {
  const [salt, expected] = stored.split(':').map(fromHex);
  const actual = await pbkdf2(password, salt);
  // Constant-time comparison: fold every byte difference into one number.
  let diff = actual.length ^ expected.length;
  for (let i = 0; i < actual.length; i++) diff |= actual[i] ^ expected[i];
  return diff === 0;
}

export async function readCredentials(request: Request) {
  const { email, password } = await readJson(request);
  return {
    email: typeof email === 'string' ? email.trim().toLowerCase() : '',
    password: typeof password === 'string' ? password : '',
  };
}

async function sessionId(token: string) {
  return toHex(new Uint8Array(await crypto.subtle.digest('SHA-256', encoder.encode(token))));
}

export async function createSession({ cookies, url }: APIContext, userId: number) {
  const token = toHex(crypto.getRandomValues(new Uint8Array(32)));
  const expiresAt = new Date(Date.now() + SESSION_TTL_MS);
  await db.insert(sessions).values({ id: await sessionId(token), userId, expiresAt });
  cookies.set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: url.protocol === 'https:',
    path: '/',
    expires: expiresAt,
  });
}

export async function destroySession({ cookies }: APIContext) {
  const token = cookies.get(SESSION_COOKIE)?.value;
  if (token) await db.delete(sessions).where(eq(sessions.id, await sessionId(token)));
  cookies.delete(SESSION_COOKIE, { path: '/' });
}

/** The signed-in user for this request, or null. */
export async function getUser({ cookies }: APIContext) {
  const token = cookies.get(SESSION_COOKIE)?.value;
  if (!token) return null;
  const [user] = await db
    .select({ id: users.id, email: users.email })
    .from(sessions)
    .innerJoin(users, eq(users.id, sessions.userId))
    .where(and(eq(sessions.id, await sessionId(token)), gt(sessions.expiresAt, new Date())));
  return user ?? null;
}
