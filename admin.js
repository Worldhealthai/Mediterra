// ================================================================
// MEDITERRA · Admin panel
// Supabase Auth login; only emails listed in public.admins can read
// or change anything (enforced by the database, see supabase/).
// ================================================================

const sb = supabase.createClient(SUPABASE_CONFIG.url, SUPABASE_CONFIG.anonKey);
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const fmtDate = d => new Date(d).toLocaleString('en-GB', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });

let toastT;
function toast(msg) {
    const t = $('#toast'); t.textContent = msg; t.classList.add('on');
    clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on'), 2400);
}

function show(view) {
    ['loginView', 'resetView', 'appView'].forEach(v => { $('#' + v).hidden = v !== view; });
}

// ── Auth ──────────────────────────────────────────────────────

$('#loginForm').addEventListener('submit', async e => {
    e.preventDefault();
    const f = e.target, msg = $('#loginMsg');
    msg.textContent = '';
    const { error } = await sb.auth.signInWithPassword({ email: f.email.value.trim(), password: f.password.value });
    if (error) msg.textContent = 'Email or password is incorrect.';
});

$('#forgotBtn').addEventListener('click', async () => {
    const email = $('#loginForm').email.value.trim();
    if (!email) { $('#loginMsg').textContent = 'Type your email above first.'; return; }
    await sb.auth.resetPasswordForEmail(email, { redirectTo: location.origin + location.pathname });
    $('#loginMsg').textContent = 'If that email is an admin, a reset link is on its way.';
});

$('#resetForm').addEventListener('submit', async e => {
    e.preventDefault();
    const { error } = await sb.auth.updateUser({ password: e.target.password.value });
    if (error) { $('#resetMsg').textContent = error.message; return; }
    history.replaceState(null, '', location.pathname);
    toast('Password saved');
    start();
});

$('#signOut').addEventListener('click', async () => { await sb.auth.signOut(); show('loginView'); });

sb.auth.onAuthStateChange((event, session) => {
    if (event === 'PASSWORD_RECOVERY') { show('resetView'); return; }
    if (event === 'SIGNED_IN') start();
    if (!session) show('loginView');
});

let started = false;
async function start() {
    const { data: { session } } = await sb.auth.getSession();
    if (!session) { show('loginView'); return; }
    const { data: ok } = await sb.rpc('is_admin');
    if (!ok) {
        await sb.auth.signOut();
        show('loginView');
        $('#loginMsg').textContent = 'This account is not an admin.';
        return;
    }
    $('#who').textContent = session.user.email;
    show('appView');
    if (started) return;
    started = true;
    initTabs();
    enquiries.load();
    applications.load();
    loadImages();
}

// ── Tabs ──────────────────────────────────────────────────────

function initTabs() {
    $$('.tab').forEach(t => t.addEventListener('click', () => {
        $$('.tab').forEach(x => x.setAttribute('aria-selected', String(x === t)));
        $$('[data-panel]').forEach(p => { p.hidden = p.dataset.panel !== t.dataset.tab; });
    }));
}

// ── Submissions (one controller per table) ────────────────────

function Inbox({ table, mount, counter, title, sub, fields, cv }) {
    const root = $(mount);
    root.innerHTML = `
        <div class="tools">
            <input class="input" type="search" placeholder="Search">
            <div class="chips">
                <button class="chip" data-f="open" aria-pressed="true">Open</button>
                <button class="chip" data-f="new" aria-pressed="false">New</button>
                <button class="chip" data-f="replied" aria-pressed="false">Replied</button>
                <button class="chip" data-f="archived" aria-pressed="false">Archived</button>
                <button class="chip" data-f="all" aria-pressed="false">All</button>
            </div>
            <button class="btn btn-line" data-act="csv">Export CSV</button>
        </div>
        <div class="split">
            <div class="list"></div>
            <aside class="detail"><p class="muted">Select an item to see the details.</p></aside>
        </div>`;
    const list = $('.list', root), detail = $('.detail', root), search = $('input[type=search]', root);
    let rows = [], filter = 'open', selected = null;

    async function load() {
        const { data, error } = await sb.from(table).select('*').order('created_at', { ascending: false });
        if (error) { list.innerHTML = `<p class="empty">Could not load: ${esc(error.message)}</p>`; return; }
        rows = data;
        render();
    }

    function visible() {
        const q = search.value.trim().toLowerCase();
        return rows.filter(r =>
            (filter === 'all' || (filter === 'open' ? r.status !== 'archived' : r.status === filter)) &&
            (!q || JSON.stringify(r).toLowerCase().includes(q)));
    }

    function render() {
        const n = rows.filter(r => r.status === 'new').length;
        const c = $(counter); c.textContent = n; c.hidden = !n;
        const v = visible();
        list.innerHTML = v.length ? v.map(r => `
            <button class="row ${r.status === 'new' ? 'is-new' : ''} ${selected === r.id ? 'is-sel' : ''}" data-id="${r.id}">
                <span class="r-date">${esc(new Date(r.created_at).toLocaleDateString('en-GB', { day: '2-digit', month: 'short' }))}</span>
                <span class="r-title">${esc(title(r))}</span>
                <span class="pill pill-${r.status}">${r.status}</span>
                <span class="r-sub">${esc(sub(r))}</span>
            </button>`).join('') : '<p class="empty">Nothing here yet.</p>';
        $$('.row', list).forEach(b => b.addEventListener('click', () => open(b.dataset.id)));
    }

    async function open(id) {
        selected = id;
        const r = rows.find(x => x.id === id);
        render();
        detail.innerHTML = `
            <p class="mono" style="color:var(--blue)">${esc(fmtDate(r.created_at))}</p>
            <h2>${esc(title(r))}</h2>
            <dl class="kv">${fields.map(([k, key, fn]) => r[key] ? `<dt>${k}</dt><dd>${fn ? fn(r[key]) : esc(r[key])}</dd>` : '').join('')}</dl>
            ${cv && r.cv_path ? '<button class="btn btn-line" data-act="cv">Download CV</button>' : ''}
            <label class="field"><span>Status</span>
                <select class="input" data-act="status">
                    ${['new', 'replied', 'archived'].map(s => `<option ${s === r.status ? 'selected' : ''}>${s}</option>`).join('')}
                </select></label>
            <label class="field"><span>Private notes</span><textarea class="input" data-act="notes" placeholder="Only visible to admins">${esc(r.notes)}</textarea></label>
            <div class="actions">
                <a class="btn" href="mailto:${encodeURIComponent(r.email)}?subject=${encodeURIComponent('Mediterra Mussel Farm')}">Reply by email</a>
                <button class="btn btn-line" data-act="save">Save notes</button>
                <button class="btn btn-danger" data-act="delete">Delete</button>
            </div>`;

        $('[data-act=status]', detail).addEventListener('change', e => update(r, { status: e.target.value }));
        $('[data-act=save]', detail).addEventListener('click', () => update(r, { notes: $('[data-act=notes]', detail).value }));
        $('[data-act=delete]', detail).addEventListener('click', () => remove(r));
        $('[data-act=cv]', detail)?.addEventListener('click', async () => {
            const { data, error } = await sb.storage.from('cvs').createSignedUrl(r.cv_path, 120, { download: true });
            if (error) return toast('Could not open the CV');
            location.href = data.signedUrl;
        });
    }

    async function update(r, patch, quiet) {
        const { error } = await sb.from(table).update(patch).eq('id', r.id);
        if (error) return toast('Could not save: ' + error.message);
        Object.assign(r, patch);
        render();
        if (!quiet) toast('Saved');
    }

    async function remove(r) {
        if (!confirm('Delete this permanently? This cannot be undone.')) return;
        if (cv && r.cv_path) await sb.storage.from('cvs').remove([r.cv_path]);
        const { error } = await sb.from(table).delete().eq('id', r.id);
        if (error) return toast('Could not delete: ' + error.message);
        rows = rows.filter(x => x.id !== r.id);
        selected = null;
        detail.innerHTML = '<p class="muted">Deleted.</p>';
        render();
    }

    function csv() {
        const v = visible();
        if (!v.length) return toast('Nothing to export');
        const cols = Object.keys(v[0]);
        const cell = x => `"${String(x ?? '').replace(/"/g, '""')}"`;
        const text = [cols.join(','), ...v.map(r => cols.map(c => cell(r[c])).join(','))].join('\n');
        const a = Object.assign(document.createElement('a'), {
            href: URL.createObjectURL(new Blob(['﻿' + text], { type: 'text/csv' })),
            download: `${table}-${new Date().toISOString().slice(0, 10)}.csv`,
        });
        a.click();
        URL.revokeObjectURL(a.href);
    }

    search.addEventListener('input', render);
    $$('.chip', root).forEach(c => c.addEventListener('click', () => {
        filter = c.dataset.f;
        $$('.chip', root).forEach(x => x.setAttribute('aria-pressed', String(x === c)));
        render();
    }));
    $('[data-act=csv]', root).addEventListener('click', csv);
    return { load };
}

const mailLink = v => `<a href="mailto:${encodeURIComponent(v)}">${esc(v)}</a>`;
const telLink = v => `<a href="tel:${esc(v.replace(/\s/g, ''))}">${esc(v)}</a>`;

const enquiries = Inbox({
    table: 'partnership_enquiries', mount: '#tab-enquiries', counter: '#countEnq',
    title: r => r.company,
    sub: r => [r.business_type, r.country, r.weekly_volume_kg ? `${r.weekly_volume_kg.toLocaleString('en-GB')} kg/week` : ''].filter(Boolean).join(' · '),
    fields: [['Email', 'email', mailLink], ['Country', 'country'], ['Business', 'business_type'],
        ['Weekly volume', 'weekly_volume_kg', v => `${Number(v).toLocaleString('en-GB')} kg`], ['Requirements', 'requirements'], ['Language', 'language']],
});

const applications = Inbox({
    table: 'job_applications', mount: '#tab-applications', counter: '#countApp', cv: true,
    title: r => r.full_name,
    sub: r => [r.interest, r.email].filter(Boolean).join(' · '),
    fields: [['Email', 'email', mailLink], ['Phone', 'phone', telLink], ['Interested in', 'interest'], ['About', 'about'], ['Language', 'language']],
});

// ── Images ────────────────────────────────────────────────────

// [slot, label, photo the site shows when nothing is uploaded, its default title]
const SLOTS = [
    ['hero', 'Hero background', 'images/farm-across-the-bay.jpg'],
    ['logo', 'Logo', 'logo-transparent.png'],
    ['method', 'Careers photo', 'images/coast.jpg'],
    ['gallery-1', 'Photo essay 1', 'images/shore.jpg', 'The shore'],
    ['gallery-2', 'Photo essay 2', 'images/bay-through-trees.jpg', 'The bay'],
    ['gallery-3', 'Photo essay 3', 'images/long-lines.jpg', 'The long-lines'],
    ['gallery-4', 'Photo essay 4', 'images/spat.jpg', 'The spat'],
    ['gallery-5', 'Photo essay 5', 'images/mussel-socks.jpg', 'The ropes'],
    ['gallery-6', 'Photo essay 6', 'images/mussels.jpg', 'The mussel'],
];

async function loadImages() {
    const { data } = await sb.from('site_images').select('*');
    const byType = Object.fromEntries((data || []).map(r => [r.image_type, r]));
    $('#slots').innerHTML = SLOTS.map(([type, label, def, defTitle]) => {
        const r = byType[type];
        const gallery = type.startsWith('gallery-');
        return `
        <div class="slot" data-type="${type}">
            <div class="slot-img ${type === 'logo' ? 'is-logo' : ''}" style="background-image:url('${esc(r ? r.image_url : def)}')">
                <span class="slot-tag">${r ? 'Uploaded' : 'Default'}</span>
            </div>
            <div class="slot-body">
                <h3>${label}</h3>
                ${gallery ? `<input class="input" data-caption placeholder="${esc(defTitle)}" value="${esc(r?.alt_text && !/^Gallery image|image$/.test(r.alt_text) ? r.alt_text : '')}">` : ''}
                <div class="actions">
                    <span class="btn btn-line file">Upload<input type="file" accept="image/jpeg,image/png,image/webp"></span>
                    ${gallery && r ? '<button class="btn btn-line" data-savecap>Save caption</button>' : ''}
                </div>
            </div>
        </div>`;
    }).join('');

    $$('.slot').forEach(slot => {
        const type = slot.dataset.type;
        $('input[type=file]', slot).addEventListener('change', e => upload(type, e.target.files[0], slot));
        $('[data-savecap]', slot)?.addEventListener('click', async () => {
            const { error } = await sb.from('site_images').update({ alt_text: $('[data-caption]', slot).value.trim() }).eq('image_type', type);
            toast(error ? 'Could not save caption' : 'Caption saved');
        });
    });
}

async function upload(type, file, slot) {
    if (!file) return;
    if (file.size > 8 * 1024 * 1024) return toast('Please use an image under 8 MB');
    toast('Uploading…');
    const path = `${type}/${Date.now()}-${file.name.replace(/[^\w.-]+/g, '-')}`;
    const { error: upErr } = await sb.storage.from(SUPABASE_CONFIG.bucketName).upload(path, file, { contentType: file.type });
    if (upErr) return toast('Upload failed: ' + upErr.message);
    const { data: { publicUrl } } = sb.storage.from(SUPABASE_CONFIG.bucketName).getPublicUrl(path);
    const caption = $('[data-caption]', slot)?.value.trim() || '';
    const { error } = await sb.from('site_images').upsert(
        { image_type: type, image_url: publicUrl, storage_path: path, alt_text: caption, is_active: true },
        { onConflict: 'image_type' });
    if (error) return toast('Could not save: ' + error.message);
    toast('Image updated on the site');
    loadImages();
}

start();
