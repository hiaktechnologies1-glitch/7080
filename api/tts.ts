// api/tts.ts (Vercel Node/Edge function example)
export default async function handler(req: Request): Promise<Response> {
  if (req.method !== 'POST') {
    return new Response('Method not allowed', { status: 405 });
  }

  const { text, lang = 'ha' } = await req.json();
  if (!text || typeof text !== 'string') {
    return new Response('Missing text', { status: 400 });
  }

  const apiKey = process.env.TTS_API_KEY;
  const endpoint = process.env.TTS_ENDPOINT_URL; // e.g. your provider's TTS URL

  if (!apiKey || !endpoint) {
    return new Response(JSON.stringify({ error: 'TTS not configured' }), {
      status: 503,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  const upstream = await fetch(endpoint, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      text: text.slice(0, 500),
      language: lang,
      output_format: 'mp3',
    }),
  });

  if (!upstream.ok) {
    return new Response('Upstream TTS failed', { status: 502 });
  }

  const arrayBuffer = await upstream.arrayBuffer();
  const base64 = Buffer.from(arrayBuffer).toString('base64');

  return new Response(
    JSON.stringify({ audioBase64: base64, mimeType: 'audio/mpeg' }),
    { status: 200, headers: { 'Content-Type': 'application/json' } }
  );
}
