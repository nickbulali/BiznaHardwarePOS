import { createClient } from '@supabase/supabase-js';
import { z } from 'zod';

const env = z
  .object({
    VITE_SUPABASE_URL: z.url(),
    VITE_SUPABASE_ANON_KEY: z.string().min(1),
  })
  .parse(import.meta.env);

// TODO(phase-1): type the client with the generated Database type from @bizna/contracts.
export const supabase = createClient(env.VITE_SUPABASE_URL, env.VITE_SUPABASE_ANON_KEY);
