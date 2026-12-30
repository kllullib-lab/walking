import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { buildAuthCallbackUrl } from '../utils/authCallback';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;

export const isDemoMode: boolean =
  import.meta.env.VITE_DEMO_MODE === 'true' ||
  !supabaseUrl ||
  !supabaseAnonKey ||
  supabaseUrl.includes('your-project-id');

export const getAuthCallbackUrl = (): string => buildAuthCallbackUrl(window.location.origin);

export const supabase: SupabaseClient | null = isDemoMode
  ? null
  : createClient(supabaseUrl!, supabaseAnonKey!, {
      auth: {
        flowType: 'pkce',
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
      },
    });
