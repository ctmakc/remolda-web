// remolda.mmix.dev — contact and newsletter forms (10.12.2026, lead-delivery pass).
// Until today main.js only pretended to send ("Message Sent!" after a timer) and the
// blog newsletter form did nothing. This Pages Function forwards the form server-side to
// the live remolda.com pipeline (/api/contact: owner e-mail + n8n card + CRM), so the copy
// uses exactly the channel remolda.com uses. Same-origin, so no CORS on remolda.com.
const UPSTREAM = 'https://remolda.com/api/contact';

const clip = (v, n) => (typeof v === 'string' ? v.trim().slice(0, n) : '');
const json = (body, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } });

export async function onRequestPost({ request }) {
  let d;
  try { d = await request.json(); } catch { return json({ success: false, message: 'Bad request' }, 400); }
  const kind = clip(d.kind, 20) === 'newsletter' ? 'newsletter' : 'contact';
  const email = clip(d.email, 300);
  const name = kind === 'newsletter'
    ? 'Newsletter subscriber'
    : [clip(d.first_name, 100), clip(d.last_name, 100)].filter(Boolean).join(' ');
  const message = kind === 'newsletter'
    ? 'Subscribe to Remolda insights (blog form on remolda.mmix.dev)'
    : clip(d.message, 5000);
  const payload = {
    name,
    email,
    organization: clip(d.company, 200) || undefined,
    industry: clip(d.industry, 200) || undefined,
    service: clip(d.service, 200) || undefined,
    message: message || undefined,
    page: ('https://remolda.mmix.dev' + clip(d.page, 200)).slice(0, 300),
    locale: 'en',
    source: 'remolda.mmix.dev',
    website: clip(d.website, 300), // honeypot, judged by remolda.com
  };
  const headers = { 'content-type': 'application/json', 'user-agent': 'remolda-mmixdev-form/1.0' };
  const ip = request.headers.get('cf-connecting-ip');
  if (ip) headers['x-forwarded-for'] = ip;
  try {
    const r = await fetch(UPSTREAM, { method: 'POST', headers, body: JSON.stringify(payload) });
    const text = await r.text();
    return new Response(text, { status: r.status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } });
  } catch (e) {
    return json({ success: false, message: 'We could not send your message right now. Please write to hello@remolda.com.' }, 502);
  }
}

export const onRequest = () => json({ error: 'method_not_allowed' }, 405);
