import { readFile, realpath, writeFile } from 'node:fs/promises';
import { dirname, isAbsolute, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createClient } from '@supabase/supabase-js';
import { readWorkspace } from '../src/features/client/workspaceModel.ts';

const repo = await realpath(fileURLToPath(new URL('..', import.meta.url)));
const uuid = /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i;

function outsideRepository(path) {
  const location = relative(repo, path);
  if (!isAbsolute(location) && location !== '..' && !location.startsWith(`..${sep}`)) {
    throw new Error('Keep all private input and output files outside this repository.');
  }
  return path;
}

async function readPrivateRequest(path) {
  if (!path || !isAbsolute(path)) throw new Error('Provide an absolute path to the private request file.');
  return JSON.parse(await readFile(outsideRepository(await realpath(path)), 'utf8'));
}

function adminClient() {
  const url = process.env.FLOW_CLIENT_SUPABASE_URL;
  const secret = process.env.FLOW_CLIENT_SUPABASE_SECRET_KEY;
  if (!url || !secret) throw new Error('Specify the dedicated project URL and server-side secret as environment variables.');
  const project = new URL(url);
  const local = ['localhost', '127.0.0.1', '[::1]'].includes(project.hostname);
  if (project.protocol !== 'https:' && !(local && project.protocol === 'http:')) throw new Error('Use HTTPS for a hosted project.');
  return createClient(project.href, secret, { auth: { persistSession: false, autoRefreshToken: false } });
}

async function seed(admin, input) {
  const parsed = readWorkspace({ ...input, id: '', revision: 0, updated_at: '', progress: {} });
  const { data, error } = await admin.from('flow_workspaces')
    .insert({ title: parsed.title, summary: parsed.summary, decisions: parsed.decisions }).select('id').single();
  if (error) throw new Error('Could not create the private workspace. Confirm the migration, project and seed format.');
  process.stdout.write(`Created workspace ${data.id}\n`);
}

async function membership(admin, input, action) {
  if (!uuid.test(input.workspaceId) || !uuid.test(input.userId)) throw new Error('Provide valid workspace and Auth user IDs.');
  const request = admin.from('flow_workspace_members');
  let result;
  if (action === 'revoke') {
    result = await request.update({ revoked_at: new Date().toISOString() })
      .eq('workspace_id', input.workspaceId).eq('user_id', input.userId).select('user_id').maybeSingle();
  } else {
    if (input.role !== 'editor' && input.role !== 'viewer') throw new Error('Set the role to editor or viewer.');
    result = await request.upsert({ workspace_id: input.workspaceId, user_id: input.userId, role: input.role, revoked_at: null })
      .select('user_id').single();
  }
  if (result.error || !result.data) throw new Error('Membership update failed. Confirm both IDs and project access.');
  process.stdout.write(action === 'grant' ? 'Membership granted.\n' : 'Membership revoked.\n');
}

async function writeAccessLink(admin, request, output) {
  const { email, siteUrl, workspaceId, role, userId } = request;
  if (typeof email !== 'string' || !email.includes('@') || !uuid.test(workspaceId)) throw new Error('Provide a client email and workspace ID.');
  const site = new URL(siteUrl);
  const local = ['localhost', '127.0.0.1', '[::1]'].includes(site.hostname);
  if (site.protocol !== 'https:' && !(local && site.protocol === 'http:')) throw new Error('Use an HTTPS app URL outside local development.');
  if (site.username || site.password || site.search || site.hash) throw new Error('Use the app base URL without credentials, query or fragment.');
  if (!output || !isAbsolute(output)) throw new Error('Provide an absolute path for the one-time link output.');
  const folder = outsideRepository(await realpath(dirname(output)));
  const linkFile = outsideRepository(resolve(folder, relative(dirname(output), output)));

  const returning = !!userId;
  if (returning) {
    if (!uuid.test(userId)) throw new Error('Provide the existing Auth user ID.');
    const { data: assigned, error } = await admin.from('flow_workspace_members').select('user_id')
      .eq('workspace_id', workspaceId).eq('user_id', userId).is('revoked_at', null).maybeSingle();
    if (error || !assigned) throw new Error('The existing user has no active membership.');
    const { data: result, error: userError } = await admin.auth.admin.getUserById(userId);
    if (userError || result.user?.email?.toLowerCase() !== email.toLowerCase()) throw new Error('That email does not match the member.');
  } else if (role !== 'editor' && role !== 'viewer') {
    throw new Error('Set the invited member role to editor or viewer.');
  }

  // generateLink creates a token for manual delivery. It does not send email.
  const { data, error } = await admin.auth.admin.generateLink({ type: returning ? 'magiclink' : 'invite', email });
  if (error || !data.user || !data.properties?.hashed_token || (returning && data.user.id !== userId)) {
    throw new Error('Could not generate an access link for that authorization.');
  }
  if (!returning) await membership(admin, { workspaceId, userId: data.user.id, role }, 'grant');

  const query = new URLSearchParams({ token_hash: data.properties.hashed_token, type: returning ? 'email' : 'invite' });
  site.hash = `/client?${query}`;
  await writeFile(linkFile, `${site.href}\n`, { encoding: 'utf8', flag: 'wx', mode: 0o600 });
  process.stdout.write('Wrote a one-time link to the requested private output file.\n');
}

try {
  const [action, requestFile, outputFile] = process.argv.slice(2);
  if (!['seed', 'grant', 'revoke', 'link'].includes(action)) throw new Error('Use seed, grant, revoke or link with a private request file.');
  const request = await readPrivateRequest(requestFile);
  const admin = adminClient();
  if (action === 'seed') await seed(admin, request);
  else if (action === 'link') await writeAccessLink(admin, request, outputFile);
  else await membership(admin, request, action);
} catch (error) {
  process.stderr.write(`${error instanceof SyntaxError ? 'The private request file is not valid JSON.' : error.message}\n`);
  process.exitCode = 1;
}
