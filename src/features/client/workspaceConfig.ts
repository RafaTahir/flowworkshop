export function readWorkspaceConfig(url: string | undefined, key: string | undefined, allowLocal: boolean) {
  const endpoint = url?.trim();
  const credential = key?.trim();
  if (!endpoint || !credential || credential.startsWith('sb_secret_')) return null;
  try {
    const project = new URL(endpoint);
    const loopback = ['localhost', '127.0.0.1', '[::1]'].includes(project.hostname);
    if (loopback && !allowLocal) return null;
    if (project.protocol !== 'https:' && !(allowLocal && loopback && project.protocol === 'http:')) return null;
    if (project.username || project.password || project.search || project.hash) return null;
    if (credential === 'sb_publishable_') return null;
    if (!credential.startsWith('sb_publishable_')) {
      const payload = credential.split('.')[1]?.replace(/-/g, '+').replace(/_/g, '/');
      if (!payload || JSON.parse(atob(payload)).role !== 'anon') return null;
    }
    return { url: endpoint, key: credential };
  } catch { return null; }
}

export const workspaceConfig = readWorkspaceConfig(
  import.meta.env.VITE_FLOW_PRIVATE_SUPABASE_URL, import.meta.env.VITE_FLOW_PRIVATE_SUPABASE_ANON_KEY, import.meta.env.DEV,
);
