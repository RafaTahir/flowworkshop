import { makeVoiceHandler } from './handler.ts';

const serviceUrl = Deno.env.get('SUPABASE_URL');
const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '';
Deno.serve(makeVoiceHandler({
  origins: (Deno.env.get('FLOW_VOICE_ORIGINS') ?? '').split(',').map(origin => origin.trim()).filter(Boolean),
  providerKey: Deno.env.get('DEEPGRAM_API_KEY') ?? '',
  quotaKey: Deno.env.get('FLOW_VOICE_RATE_SECRET') ?? '',
  async reserve(requestKey) {
    if (!serviceUrl || !serviceKey) throw new Error('Quota unavailable');
    const response = await fetch(serviceUrl + '/rest/v1/rpc/flow_reserve_voice', {
      method: 'POST', headers: { apikey: serviceKey, Authorization: 'Bearer ' + serviceKey, 'Content-Type': 'application/json' },
      body: JSON.stringify({ p_client: requestKey }), signal: AbortSignal.timeout(5000),
    });
    if (!response.ok) throw new Error('Quota unavailable');
    return await response.json() === true;
  },
}));

