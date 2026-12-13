import { createClient } from '@supabase/supabase-js';

const supabaseUrl = (import.meta.env.VITE_SUPABASE_URL || '').trim();
const supabaseAnonKey = (import.meta.env.VITE_SUPABASE_ANON_KEY || '').trim();

const looksValidUrl =
  /^https:\/\/[a-z0-9-]+\.supabase\.co$/i.test(supabaseUrl) ||
  /^https?:\/\/localhost(:\d+)?$/i.test(supabaseUrl) ||
  /^https?:\/\/127\.0\.0\.1(:\d+)?$/i.test(supabaseUrl);

const looksValidKey =
  supabaseAnonKey.length > 20 &&
  !supabaseAnonKey.includes('your-public-anon');

export const isSupabaseConfigured = Boolean(looksValidUrl && looksValidKey);

export const supabase = isSupabaseConfigured
  ? createClient(supabaseUrl, supabaseAnonKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: false,
      },
    })
  : null;
