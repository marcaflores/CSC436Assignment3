// The Supabase client for accounts and saved teams. The publishable key is meant to ship in the
// browser: on its own it can only do what the database's row-level security rules allow, which
// is each signed-in user reading and changing their own teams (see supabase/schema.sql).
// AuthProvider imports this file on demand, because the library is about 200 kB.
import { createClient } from '@supabase/supabase-js'
import { accountsConfigured } from './accounts'

export const supabase = accountsConfigured
  ? createClient(import.meta.env.VITE_SUPABASE_URL, import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY)
  : null
