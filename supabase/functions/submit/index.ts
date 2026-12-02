// ================================================================
// MEDITERRA · Edge Function "submit"
// Receives the website's partnership and careers forms, saves them,
// stores CVs in the private "cvs" bucket, and emails a branded
// notification to MAIL_TO through Resend.
//
// Secrets (Supabase → Edge Functions → Secrets):
//   RESEND_API_KEY   required for email (saving works without it)
//   MAIL_TO          optional, defaults to mediterramf@gmail.com
//   MAIL_FROM        optional, defaults to Resend's test sender
// SUPABASE_URL and the project's secret key are provided automatically.
// ================================================================

import { createClient } from 'npm:@supabase/supabase-js@2';

const MAIL_TO = Deno.env.get('MAIL_TO') ?? 'mediterramf@gmail.com';
const MAIL_FROM = Deno.env.get('MAIL_FROM') ?? 'Mediterra Website <onboarding@resend.dev>';
const RESEND_API_KEY = Deno.env.get('RESEND_API_KEY');
const MAX_CV = 5 * 1024 * 1024;
const CV_TYPES: Record<string, string> = {
  'application/pdf': 'pdf',
  'application/msword': 'doc',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document': 'docx',
};

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, 'Content-Type': 'application/json' } });

// Prefer the new secret keys; fall back to the legacy service-role key
function serverKey(): string {
  try {
    const keys = JSON.parse(Deno.env.get('SUPABASE_SECRET_KEYS') ?? '{}');
    const k = keys.default ?? Object.values(keys)[0];
    if (typeof k === 'string' && k) return k;
  } catch { /* not set */ }
  return Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '';
}
const db = createClient(Deno.env.get('SUPABASE_URL')!, serverKey(), { auth: { persistSession: false } });

const clean = (v: FormDataEntryValue | null, max = 2000) =>
  typeof v === 'string' ? v.trim().slice(0, max) : '';
const validEmail = (v: string) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v);
const esc = (s: string) =>
  s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!));

// ── Branded email ───────────────────────────────────────────────
function emailHtml(title: string, intro: string, rows: [string, string][], footer: string) {
  const body = rows
    .filter(([, v]) => v)
    .map(([k, v]) => `
      <tr>
        <td style="padding:14px 0;border-bottom:1px solid #E3E8EC;width:38%;vertical-align:top;font:600 11px/1.4 Arial,sans-serif;letter-spacing:.12em;text-transform:uppercase;color:#41677e">${esc(k)}</td>
        <td style="padding:14px 0;border-bottom:1px solid #E3E8EC;vertical-align:top;font:15px/1.55 Arial,sans-serif;color:#062443;white-space:pre-wrap">${esc(v)}</td>
      </tr>`).join('');
  return `<!doctype html><html><body style="margin:0;background:#EEF1F3;padding:32px 12px">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:600px;margin:0 auto;background:#FFFFFF;border-radius:16px;overflow:hidden">
    <tr><td style="background:#062443;background:linear-gradient(135deg,#04162a,#0f4a63);padding:28px 32px">
      <div style="font:600 11px/1 Arial,sans-serif;letter-spacing:.24em;text-transform:uppercase;color:#7cc5e3">Mediterra Mussel Farm</div>
      <div style="font:400 28px/1.15 Georgia,serif;color:#EEF1F3;margin-top:12px">${esc(title)}</div>
    </td></tr>
    <tr><td style="padding:28px 32px 8px">
      <p style="margin:0 0 8px;font:15px/1.6 Arial,sans-serif;color:#3a5566">${esc(intro)}</p>
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0">${body}</table>
    </td></tr>
    <tr><td style="padding:20px 32px 28px;font:13px/1.6 Arial,sans-serif;color:#41677e">${footer}</td></tr>
  </table>
  <p style="text-align:center;font:12px/1.6 Arial,sans-serif;color:#8aa3b5;margin:16px 0 0">Sent from the contact forms on mediterramf.com</p>
</body></html>`;
}

async function sendEmail(subject: string, html: string, replyTo: string, attachment?: { filename: string; content: string }) {
  if (!RESEND_API_KEY) { console.warn('RESEND_API_KEY not set: saved without emailing'); return false; }
  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${RESEND_API_KEY}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      from: MAIL_FROM, to: [MAIL_TO], reply_to: replyTo, subject, html,
      ...(attachment ? { attachments: [attachment] } : {}),
    }),
  });
  if (!res.ok) console.error('Resend error', res.status, await res.text());
  return res.ok;
}

const toBase64 = (buf: ArrayBuffer) => {
  const bytes = new Uint8Array(buf);
  let s = '';
  for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(s);
};

// ── Handler ─────────────────────────────────────────────────────
Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  if (req.method !== 'POST') return json({ error: 'Method not allowed' }, 405);

  let fd: FormData;
  try { fd = await req.formData(); } catch { return json({ error: 'Invalid form' }, 400); }

  // Spam traps: a hidden field people never fill, and a form filled too fast to be human
  if (clean(fd.get('website'))) return json({ ok: true });
  const started = Number(clean(fd.get('started')));
  if (started && Date.now() - started < 2500) return json({ ok: true });

  const lang = clean(fd.get('language'), 5) || 'en';
  const form = clean(fd.get('form'), 20);

  if (form === 'partnership') {
    const row = {
      company: clean(fd.get('company'), 200),
      country: clean(fd.get('country'), 100),
      business_type: clean(fd.get('business_type'), 100),
      email: clean(fd.get('email'), 200),
      weekly_volume_kg: Math.max(0, Math.min(100000, parseInt(clean(fd.get('weekly_volume_kg'), 10)) || 0)) || null,
      requirements: clean(fd.get('requirements'), 4000),
      language: lang,
    };
    if (!row.company || !validEmail(row.email)) return json({ error: 'Missing company or valid email' }, 400);

    const { error } = await db.from('partnership_enquiries').insert(row);
    if (error) { console.error(error); return json({ error: 'Could not save' }, 500); }

    await sendEmail(
      `New partnership enquiry: ${row.company}`,
      emailHtml('New partnership enquiry', 'Someone filled in the partnership form on the website.', [
        ['Company', row.company], ['Country', row.country], ['Business type', row.business_type],
        ['Weekly volume', row.weekly_volume_kg ? `${row.weekly_volume_kg.toLocaleString('en-GB')} kg` : ''],
        ['Email', row.email], ['Requirements', row.requirements], ['Page language', lang.toUpperCase()],
      ], 'Reply to this email to answer them directly. All enquiries are also in your admin panel.'),
      row.email,
    );
    return json({ ok: true });
  }

  if (form === 'careers') {
    const row: Record<string, string | null> = {
      full_name: clean(fd.get('full_name'), 200),
      email: clean(fd.get('email'), 200),
      phone: clean(fd.get('phone'), 50),
      interest: clean(fd.get('interest'), 100),
      about: clean(fd.get('about'), 4000),
      cv_path: null,
      language: lang,
    };
    if (!row.full_name || !validEmail(row.email!)) return json({ error: 'Missing name or valid email' }, 400);
    if (clean(fd.get('consent')) !== 'on') return json({ error: 'Consent required' }, 400);

    let attachment: { filename: string; content: string } | undefined;
    const cv = fd.get('cv');
    if (cv instanceof File && cv.size > 0) {
      const ext = CV_TYPES[cv.type];
      if (!ext) return json({ error: 'CV must be PDF or Word' }, 400);
      if (cv.size > MAX_CV) return json({ error: 'CV must be under 5 MB' }, 400);
      const buf = await cv.arrayBuffer();
      const safe = row.full_name!.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40) || 'cv';
      const path = `${new Date().toISOString().slice(0, 7)}/${crypto.randomUUID()}-${safe}.${ext}`;
      const { error: upErr } = await db.storage.from('cvs').upload(path, buf, { contentType: cv.type });
      if (upErr) { console.error(upErr); return json({ error: 'Could not store CV' }, 500); }
      row.cv_path = path;
      attachment = { filename: `CV-${safe}.${ext}`, content: toBase64(buf) };
    }

    const { error } = await db.from('job_applications').insert(row);
    if (error) { console.error(error); return json({ error: 'Could not save' }, 500); }

    await sendEmail(
      `New job application: ${row.full_name}`,
      emailHtml('New job application', 'Someone applied through the careers form on the website.', [
        ['Name', row.full_name!], ['Email', row.email!], ['Phone', row.phone ?? ''],
        ['Interested in', row.interest ?? ''], ['About them', row.about ?? ''],
        ['CV', row.cv_path ? 'Attached to this email, and stored privately in your admin panel' : 'Not provided'],
        ['Page language', lang.toUpperCase()],
      ], 'Reply to this email to answer them directly. All applications are also in your admin panel.'),
      row.email!,
      attachment,
    );
    return json({ ok: true });
  }

  return json({ error: 'Unknown form' }, 400);
});
