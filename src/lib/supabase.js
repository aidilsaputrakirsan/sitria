import { createClient } from '@supabase/supabase-js'

// URL & anon (publishable) key memang aman berada di frontend.
// Keamanan data dijaga oleh Row Level Security di database (lihat supabase/schema.sql).
const url = import.meta.env.VITE_SUPABASE_URL
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY

if (!url || !anonKey) {
  throw new Error('VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY belum diisi di .env')
}

export const supabase = createClient(url, anonKey)
