import type { AstroGlobal } from 'astro';

export interface Task {
  id: number;
  title: string;
  completed: boolean;
}

/** Calls this app's own JSON API over HTTP on behalf of the visitor, forwarding their cookies. */
export async function api<T>(Astro: AstroGlobal, path: string): Promise<T> {
  const res = await fetch(new URL(path, Astro.url), {
    headers: { cookie: Astro.request.headers.get('cookie') ?? '' },
  });
  if (!res.ok) throw new Error(`GET ${path} failed with ${res.status}`);
  return res.json();
}
