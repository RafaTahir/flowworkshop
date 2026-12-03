import { createClient, type SupabaseClient } from '@supabase/supabase-js';

import { workspaceConfig } from './workspaceConfig';

function createWorkspaceClient(): SupabaseClient | null {
  if (!workspaceConfig) return null;
  try {
    const { url, key } = workspaceConfig;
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
