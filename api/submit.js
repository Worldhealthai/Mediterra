// ================================================================
// MEDITERRA · Vercel function /api/submit
// Receives the partnership and careers forms, saves them to Supabase,
// stores CVs in the private "cvs" bucket, and emails a branded
// notification to mediterramf@gmail.com through Resend.
//
// Vercel environment variables:
//   RESEND_API_KEY   required for email
//   MAIL_TO          optional, defaults to mediterramf@gmail.com
//   MAIL_FROM        optional, defaults to website@mediterramf.com, and
//                    falls back to Resend's test sender until the domain
//                    is verified in Resend
// Saving uses the site's public key with insert-only rules (see
// supabase/3-website-inserts.sql); visitors can never read submissions.
// ================================================================

const SUPABASE_URL = 'https://rwpapbwtcmgdptiwmicr.supabase.co';
const SUPABASE_ANON = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InJ3cGFwYnd0Y21nZHB0aXdtaWNyIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzI4OTQ3MDcsImV4cCI6MjA4ODQ3MDcwN30.wP6ZEa_7xmj-S31ZAHZidWsz1yXZpBUUqBk09y53xb8';
const MAIL_TO = process.env.MAIL_TO || 'mediterramf@gmail.com';
const MAIL_FROM = process.env.MAIL_FROM || 'Mediterra Website <website@mediterramf.com>';
const MAIL_FROM_TEST = 'Mediterra Website <onboarding@resend.dev>';
const MAX_CV = 5 * 1024 * 1024;
const CV_TYPES = {
  'application/pdf': 'pdf',
  'application/msword': 'doc',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document': 'docx',
};

const json = (body, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });
const clean = (v, max = 2000) => (typeof v === 'string' ? v.trim().slice(0, max) : '');
const validEmail = v => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

// ── Supabase (public key, insert-only) ────────────────────────
async function saveRow(table, row) {
  const res = await fetch(`${SUPABASE_URL}/rest/v1/${table}`, {
    method: 'POST',
    headers: { apikey: SUPABASE_ANON, Authorization: `Bearer ${SUPABASE_ANON}`, 'Content-Type': 'application/json', Prefer: 'return=minimal' },
    body: JSON.stringify(row),
  });
  if (!res.ok) console.error('Save failed', table, res.status, await res.text());
  return res.ok;
}

async function saveCv(path, buf, type) {
  const res = await fetch(`${SUPABASE_URL}/storage/v1/object/cvs/${path}`, {
    method: 'POST',
    headers: { apikey: SUPABASE_ANON, Authorization: `Bearer ${SUPABASE_ANON}`, 'Content-Type': type },
    body: buf,
  });
  if (!res.ok) console.error('CV upload failed', res.status, await res.text());
  return res.ok;
}

// ── Branded email ─────────────────────────────────────────────
function emailHtml(title, intro, rows, footer) {
  const body = rows.filter(([, v]) => v).map(([k, v]) => `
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

async function sendEmail(subject, html, replyTo, attachment) {
  const key = process.env.RESEND_API_KEY;
  if (!key) { console.error('RESEND_API_KEY is not set in Vercel'); return false; }
  const send = from => fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ from, to: [MAIL_TO], reply_to: replyTo, subject, html, ...(attachment ? { attachments: [attachment] } : {}) }),
  });
  let res = await send(MAIL_FROM);
  // Domain not verified yet in Resend: retry with Resend's test sender
  if (!res.ok && MAIL_FROM !== MAIL_FROM_TEST) {
    console.warn('Resend refused', MAIL_FROM, res.status, await res.text());
    res = await send(MAIL_FROM_TEST);
  }
  if (!res.ok) console.error('Resend error', res.status, await res.text());
  return res.ok;
}

// ── Handler ───────────────────────────────────────────────────
export async function POST(request) {
  let fd;
  try { fd = await request.formData(); } catch { return json({ error: 'Invalid form' }, 400); }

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
      weekly_volume_kg: Math.max(0, Math.min(100000, parseInt(clean(fd.get('weekly_volume_kg'), 10), 10) || 0)) || null,
      requirements: clean(fd.get('requirements'), 4000),
      language: lang,
    };
    if (!row.company || !validEmail(row.email)) return json({ error: 'Missing company or valid email' }, 400);

    const [saved, mailed] = await Promise.all([
      saveRow('partnership_enquiries', row),
      sendEmail(
        `New partnership enquiry: ${row.company}`,
        emailHtml('New partnership enquiry', 'Someone filled in the partnership form on the website.', [
          ['Company', row.company], ['Country', row.country], ['Business type', row.business_type],
          ['Weekly volume', row.weekly_volume_kg ? `${row.weekly_volume_kg.toLocaleString('en-GB')} kg` : ''],
          ['Email', row.email], ['Requirements', row.requirements], ['Page language', lang.toUpperCase()],
        ], 'Reply to this email to answer them directly. All enquiries are also in your admin panel.'),
        row.email,
      ),
    ]);
    return saved || mailed ? json({ ok: true, saved, mailed }) : json({ error: 'Could not send' }, 502);
  }

  if (form === 'careers') {
    const row = {
      full_name: clean(fd.get('full_name'), 200),
      email: clean(fd.get('email'), 200),
      phone: clean(fd.get('phone'), 50),
      interest: clean(fd.get('interest'), 100),
      about: clean(fd.get('about'), 4000),
      cv_path: null,
      language: lang,
    };
    if (!row.full_name || !validEmail(row.email)) return json({ error: 'Missing name or valid email' }, 400);
    if (clean(fd.get('consent')) !== 'on') return json({ error: 'Consent required' }, 400);

    let attachment;
    const cv = fd.get('cv');
    if (cv && typeof cv === 'object' && cv.size > 0) {
      const ext = CV_TYPES[cv.type];
      if (!ext) return json({ error: 'CV must be PDF or Word' }, 400);
      if (cv.size > MAX_CV) return json({ error: 'CV must be under 5 MB' }, 400);
      const buf = Buffer.from(await cv.arrayBuffer());
      const safe = row.full_name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40) || 'cv';
      const path = `${new Date().toISOString().slice(0, 7)}/${crypto.randomUUID()}-${safe}.${ext}`;
      if (await saveCv(path, buf, cv.type)) row.cv_path = path;
      attachment = { filename: `CV-${safe}.${ext}`, content: buf.toString('base64') };
    }

    const [saved, mailed] = await Promise.all([
      saveRow('job_applications', row),
      sendEmail(
        `New job application: ${row.full_name}`,
        emailHtml('New job application', 'Someone applied through the careers form on the website.', [
          ['Name', row.full_name], ['Email', row.email], ['Phone', row.phone],
          ['Interested in', row.interest], ['About them', row.about],
          ['CV', attachment ? 'Attached to this email' : 'Not provided'],
          ['Page language', lang.toUpperCase()],
        ], 'Reply to this email to answer them directly. All applications are also in your admin panel.'),
        row.email,
        attachment,
      ),
    ]);
    return saved || mailed ? json({ ok: true, saved, mailed }) : json({ error: 'Could not send' }, 502);
  }

  return json({ error: 'Unknown form' }, 400);
}
