// Pit Wall endpoint. Runs on the server (the only non-static route).
// Needs ANTHROPIC_API_KEY (or another credential the SDK can resolve) in the server environment.
import type { APIRoute } from 'astro';
import Anthropic from '@anthropic-ai/sdk';
import { SYSTEM_PROMPT, SETTINGS } from '../../lib/pitwall-knowledge';

export const prerender = false;

const MODEL = 'claude-opus-5-5';
const MAX_TURNS = 12;
const MAX_CHARS = 1500;

const SCHEMA = {
  type: 'object',
  additionalProperties: false,
  required: ['answer', 'widget', 'guide_url', 'guide_title', 'followups', 'based_on'],
  properties: {
    answer: { type: 'string' },
    widget: { type: 'string', enum: ['none', 'tyres', 'pitstop', 'points'] },
    guide_url: { type: 'string' },
    guide_title: { type: 'string' },
    followups: { type: 'array', items: { type: 'string' } },
    based_on: {
      type: 'array',
      items: {
        type: 'object',
        additionalProperties: false,
        required: ['label', 'url', 'updated'],
        properties: { label: { type: 'string' }, url: { type: 'string' }, updated: { type: 'string' } },
      },
    },
  },
} as const;

// Very small in-memory rate limit (per server instance).
const hits = new Map<string, number[]>();
function limited(ip: string) {
  const nowMs = Date.now();
  const list = (hits.get(ip) || []).filter((t) => nowMs - t < 60_000);
  list.push(nowMs);
  hits.set(ip, list);
  return list.length > 12;
}

let client: Anthropic | null = null;
const getClient = () => (client ??= new Anthropic());

const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });

export const POST: APIRoute = async ({ request, clientAddress }) => {
  if (limited(clientAddress || 'anon')) return json({ error: 'rate_limited', message: "Slow down, you're making the pit wall nervous. Try again in a minute." }, 429);

  let body: any;
  try { body = await request.json(); } catch { return json({ error: 'bad_request' }, 400); }

  const history = Array.isArray(body?.messages) ? body.messages.slice(-MAX_TURNS) : [];
  const msgs: Anthropic.Beta.BetaMessageParam[] = history
    .filter((m: any) => (m?.role === 'user' || m?.role === 'assistant') && typeof m.content === 'string' && m.content.trim())
    .map((m: any) => ({ role: m.role, content: String(m.content).slice(0, MAX_CHARS) }));
  if (!msgs.length || msgs[msgs.length - 1].role !== 'user') return json({ error: 'bad_request' }, 400);

  // Page context and answer depth go into the latest user turn, so the system prompt stays cacheable.
  const ctx = body?.context && typeof body.context === 'object' ? JSON.stringify(body.context).slice(0, 1200) : '{}';
  const mode = body?.mode === 'deep' ? 'Go deeper' : 'Quick answer';
  const last = msgs[msgs.length - 1];
  last.content = `<page_context>${ctx}</page_context>\n<reader_date>${String(body?.today || '').slice(0, 40)}</reader_date>\n<mode>${mode}</mode>\n\n${last.content}`;

  try {
    const response = await getClient().beta.messages.create({
      model: MODEL,
      max_tokens: 16000,
      betas: ['server-side-fallback-2026-07-01'],
      fallbacks: 'default',
      output_config: { effort: SETTINGS.effort as 'low', format: { type: 'json_schema', schema: SCHEMA } },
      system: [{ type: 'text', text: SYSTEM_PROMPT, cache_control: { type: 'ephemeral' } }],
      messages: msgs,
    });

    if (response.stop_reason === 'refusal') {
      return json({ answer: "That's one I can't help with here. Ask me anything about the racing, though!", widget: 'none', guide_url: '', guide_title: '', followups: ['Explain this like I\'m new', 'What should I watch first?'], based_on: [] });
    }
    const text = response.content.filter((b): b is Anthropic.Beta.BetaTextBlock => b.type === 'text').map((b) => b.text).join('');
    const data = JSON.parse(text);
    data.followups = (data.followups || []).slice(0, 3);
    // Only allow internal links in guide/based_on
    if (typeof data.guide_url !== 'string' || !data.guide_url.startsWith('/')) { data.guide_url = ''; data.guide_title = ''; }
    data.based_on = (data.based_on || []).filter((b: any) => typeof b.url === 'string' && (b.url.startsWith('/') || b.url === ''));
    data.connected = SETTINGS.connectResults;
    return json(data);
  } catch (err) {
    if (err instanceof Anthropic.AuthenticationError) return json({ error: 'not_configured' }, 503);
    if (err instanceof Anthropic.RateLimitError) return json({ error: 'busy', message: 'The pit wall is swamped right now. Try again in a moment.' }, 503);
    if (err instanceof Anthropic.APIError) { console.error('Pit Wall API error', err.status, err.message); return json({ error: 'upstream' }, 502); }
    if (err instanceof SyntaxError) return json({ error: 'upstream' }, 502);
    // Missing credentials throw before any request is made
    console.error('Pit Wall error:', (err as Error)?.message);
    return json({ error: 'not_configured' }, 503);
  }
};
