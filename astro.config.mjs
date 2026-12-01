// @ts-check
import { defineConfig } from 'astro/config';

import cloudflare from '@astrojs/cloudflare';

// https://astro.build/config
export default defineConfig({
  output: 'server',
  adapter: cloudflare(),
  // Sessions are hand-written on top of D1 (see src/lib/auth.ts), so skip Astro's KV-backed ones.
  session: false,
});
