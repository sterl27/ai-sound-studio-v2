import { createClient } from '@supabase/supabase-js';
import { projectId, publicAnonKey } from './info';

// Initialize Supabase client
export const supabase = createClient(
  `https://${projectId}.supabase.co`,
  publicAnonKey,
  {
    auth: {
      // Enable magic link authentication
      autoRefreshToken: true,
      persistSession: true,
      detectSessionInUrl: true,
      // Configure redirect URL for magic link
      redirectTo: typeof window !== 'undefined' ? window.location.origin : undefined
    }
  }
);