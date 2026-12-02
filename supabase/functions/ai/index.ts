// Edge Function "ai" (Supabase, Deno). Logika ada di handler.ts.
// Deploy: lihat docs/fitur/asisten-ai.md (bisa lewat Dashboard, tanpa CLI).
import { createClient } from 'npm:@supabase/supabase-js@2'
import { handle } from './handler.ts'

Deno.serve(req => handle(req, Deno.env.toObject(), createClient))
