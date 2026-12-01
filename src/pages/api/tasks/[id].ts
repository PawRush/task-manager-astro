import type { APIRoute } from 'astro';
import { and, eq } from 'drizzle-orm';
import { db } from '../../../db';
import { tasks } from '../../../db/schema';
import { jsonError, readJson, unauthorized } from '../../../lib/http';

/** Matches the task in the URL only if it belongs to the given user. */
const ownTask = (userId: number, id: string | undefined) =>
  and(eq(tasks.id, Number(id)), eq(tasks.userId, userId));

export const PATCH: APIRoute = async ({ locals, params, request }) => {
  if (!locals.user) return unauthorized();

  const { completed } = await readJson(request);
  if (typeof completed !== 'boolean') return jsonError(400, '"completed" must be a boolean.');

  const [task] = await db
    .update(tasks)
    .set({ completed })
    .where(ownTask(locals.user.id, params.id))
    .returning({ id: tasks.id, title: tasks.title, completed: tasks.completed });
  return task ? Response.json({ task }) : jsonError(404, 'Task not found.');
};

export const DELETE: APIRoute = async ({ locals, params }) => {
  if (!locals.user) return unauthorized();

  const deleted = await db
    .delete(tasks)
    .where(ownTask(locals.user.id, params.id))
    .returning({ id: tasks.id });
  return deleted.length ? new Response(null, { status: 204 }) : jsonError(404, 'Task not found.');
};
