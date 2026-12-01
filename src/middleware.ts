import { defineMiddleware } from 'astro:middleware';
import { getUser } from './lib/auth';

export const onRequest = defineMiddleware(async (context, next) => {
  // The health check must not depend on the database or on auth.
  if (context.url.pathname === '/api/health') return next();

  context.locals.user = await getUser(context);
  if (!context.locals.user && context.url.pathname === '/') {
    return context.redirect('/sign-in');
  }
  return next();
});
