import { createClient, type SupabaseClient } from '@supabase/supabase-js';

function createWorkspaceClient(): SupabaseClient | null {
  const url = import.meta.env.VITE_FLOW_PRIVATE_SUPABASE_URL?.trim();
  const key = import.meta.env.VITE_FLOW_PRIVATE_SUPABASE_ANON_KEY?.trim();
  if (!url || !key || key.startsWith('sb_secret_')) return null;

  try {
    if (!key.startsWith('sb_publishable_')) {
      const payload = JSON.parse(atob(key.split('.')[1].replace(/-/g, '+').replace(/_/g, '/'))) as { role?: string };
      if (payload.role !== 'anon') return null;
    }
    const project = new URL(url);
    const local = ['localhost', '127.0.0.1', '[::1]'].includes(project.hostname);
    if (project.protocol !== 'https:' && !(import.meta.env.DEV && local && project.protocol === 'http:')) return null;
    let storage: Storage | undefined;
    try {
      storage = globalThis.sessionStorage;
    } catch {
      // Session persistence is optional in a restricted browser.
    }
    return createClient(url, key, {
      auth: {
        storage,
        persistSession: !!storage,
        storageKey: 'flow-private-auth',
        detectSessionInUrl: false,
        flowType: 'pkce',
      },
      global: {
        fetch: (input, init) => fetch(input, { ...init, cache: 'no-store', referrerPolicy: 'no-referrer' }),
      },
    });
  } catch {
    return null;
  }
}

export const privateSupabase = createWorkspaceClient();
