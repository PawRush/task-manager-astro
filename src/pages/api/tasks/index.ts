import type { APIRoute } from 'astro';
import { eq } from 'drizzle-orm';
import { db } from '../../../db';
import { tasks } from '../../../db/schema';
import { jsonError, readJson, unauthorized } from '../../../lib/http';

const taskFields = { id: tasks.id, title: tasks.title, completed: tasks.completed };

export const GET: APIRoute = async ({ locals }) => {
  if (!locals.user) return unauthorized();

  const rows = await db
    .select(taskFields)
    .from(tasks)
    .where(eq(tasks.userId, locals.user.id))
    .orderBy(tasks.id);
  return Response.json({ tasks: rows });
};

export const POST: APIRoute = async ({ locals, request }) => {
  if (!locals.user) return unauthorized();

  const { title } = await readJson(request);
  if (typeof title !== 'string' || !title.trim() || title.length > 200) {
    return jsonError(400, 'Title is required (200 characters at most).');
  }

  const [task] = await db
    .insert(tasks)
    .values({ userId: locals.user.id, title: title.trim() })
    .returning(taskFields);
  return Response.json({ task }, { status: 201 });
};
