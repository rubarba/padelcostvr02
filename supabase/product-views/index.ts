// Public view counts use the Supabase anonymous key at the gateway; privileged
// credentials remain exclusively in this server-side function.
const origins = new Set(['https://padelcost.pt', 'https://www.padelcost.pt']);
Deno.serve(async (req: Request) => {
  const origin = req.headers.get('Origin') || '';
  if (!origins.has(origin)) return new Response('Forbidden', { status: 403 });
  const headers = {
    'Access-Control-Allow-Origin': origin,
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'Access-Control-Allow-Headers': 'authorization, apikey, content-type',
    'Cache-Control': 'no-store', 'Vary': 'Origin',
  };
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers });
  const match = /\/v1\/views\/([a-f0-9]{64})$/.exec(new URL(req.url).pathname);
  if (!match) return new Response('Not found', { status: 404, headers });
  if (req.method !== 'GET' && req.method !== 'POST') return new Response('Method not allowed', { status: 405, headers });
  const url = Deno.env.get('SUPABASE_URL');
  const key = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
  if (!url || !key) return new Response('Unavailable', { status: 503, headers });
  try {
    const response = await fetch(`${url}/rest/v1/rpc/padel_view_count`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', apikey: key, Authorization: `Bearer ${key}` },
      body: JSON.stringify({ p_key: match[1], p_increment: req.method === 'POST' }),
    });
    if (!response.ok) return new Response('Unavailable', { status: 503, headers });
    const value = Number(await response.json());
    if (!Number.isSafeInteger(value) || value < 0) return new Response('Unavailable', { status: 503, headers });
    return Response.json({ views: value }, { headers });
  } catch (_) {
    return new Response('Unavailable', { status: 503, headers });
  }
});
