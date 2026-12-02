// ================================================================
// MEDITERRA — site interactions (English + Greek)
// Every block checks for its own elements, so this file also runs on
// el/index.html and insights.html.
// ================================================================

const $  = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const finePtr = matchMedia('(hover: hover) and (pointer: fine)').matches;
const LANG = (document.documentElement.lang || 'en').startsWith('el') ? 'el' : 'en';
const EMAIL = 'mediterramf@gmail.com';

const T = {
    en: {
        copied: 'Copied to clipboard', copyFail: 'Copy failed', copy: 'Copy', copiedBtn: 'Copied',
        opening: 'Opening your email app', notGiven: 'not given',
        errCompany: 'Please add your company name.', errName: 'Please add your full name.',
        errEmail: 'Please add a valid email address.', errConsent: 'Please tick the box to continue.',
        bCompany: 'Company', bCountry: 'Country', bType: 'Type', bVolume: 'Volume', bEmail: 'Email', bNotes: 'Notes', perWeek: '/ week',
        pSubject: (c, t) => `Partnership enquiry: ${c} (${t})`,
        pBody: r => `Hello Mediterra,\n\nWe would like to discuss a partnership.\n\nCompany: ${r.company}\nCountry: ${r.country}\nBusiness type: ${r.type}\nEstimated weekly volume: ${r.volume}\nEmail: ${r.email}\n\nAdditional requirements:\n${r.notes}\n\nKind regards,`,
        cSubject: (n, i) => `Job application: ${n} (${i})`,
        cBody: r => `Hello Mediterra,\n\nI would like to apply to work with you.\n\nName: ${r.name}\nEmail: ${r.email}\nPhone: ${r.phone}\nInterested in: ${r.interest}\n\nAbout me:\n${r.about}\n\nMy CV is attached.\n\nKind regards,\n${r.name}`,
        calIn: 'In season', calMaybe: 'Possible, depending on conditions', calOut: 'Out of season',
        calNow: (m, s) => `It's ${m} now: ${s.toLowerCase()}.`, calNext: ' The next harvest starts in May.',
        sending: 'Sending…', sentT: 'Thank you.', sentP: 'Your enquiry has reached us. We will reply within one working day.', sentC: 'Your application has reached us. We will be in touch when a suitable position opens.',
        errCv: 'Please choose a PDF or Word file under 5 MB.',
        sendFail: 'Sorry, that did not send. Please try again in a moment, or email us at',
    },
    el: {
        copied: 'Αντιγράφηκε', copyFail: 'Η αντιγραφή απέτυχε', copy: 'Αντιγραφή', copiedBtn: 'Αντιγράφηκε',
        opening: 'Ανοίγει το πρόγραμμα email σας', notGiven: 'δεν δόθηκε',
        errCompany: 'Συμπληρώστε την επωνυμία της εταιρείας.', errName: 'Συμπληρώστε το ονοματεπώνυμό σας.',
        errEmail: 'Συμπληρώστε ένα έγκυρο email.', errConsent: 'Επιλέξτε το πλαίσιο για να συνεχίσετε.',
        bCompany: 'Εταιρεία', bCountry: 'Χώρα', bType: 'Τύπος', bVolume: 'Όγκος', bEmail: 'Email', bNotes: 'Σημειώσεις', perWeek: '/ εβδομάδα',
        pSubject: (c, t) => `Αίτημα συνεργασίας: ${c} (${t})`,
        pBody: r => `Καλησπέρα σας,\n\nΘα θέλαμε να συζητήσουμε μια συνεργασία.\n\nΕταιρεία: ${r.company}\nΧώρα: ${r.country}\nΤύπος επιχείρησης: ${r.type}\nΕκτιμώμενος εβδομαδιαίος όγκος: ${r.volume}\nEmail: ${r.email}\n\nΕπιπλέον απαιτήσεις:\n${r.notes}\n\nΜε εκτίμηση,`,
        cSubject: (n, i) => `Αίτηση εργασίας: ${n} (${i})`,
        cBody: r => `Καλησπέρα σας,\n\nΘα ήθελα να κάνω αίτηση για εργασία.\n\nΟνοματεπώνυμο: ${r.name}\nEmail: ${r.email}\nΤηλέφωνο: ${r.phone}\nΜε ενδιαφέρει: ${r.interest}\n\nΛίγα λόγια για εμένα:\n${r.about}\n\nΕπισυνάπτω το βιογραφικό μου.\n\nΜε εκτίμηση,\n${r.name}`,
        calIn: 'Εντός περιόδου', calMaybe: 'Πιθανό, ανάλογα με τις συνθήκες', calOut: 'Εκτός περιόδου',
        calNow: (m, s) => `Τώρα είναι ${m}: ${s.toLowerCase()}.`, calNext: ' Η επόμενη συγκομιδή ξεκινά τον Μάιο.',
        sending: 'Αποστολή…', sentT: 'Σας ευχαριστούμε.', sentP: 'Το αίτημά σας ελήφθη. Θα απαντήσουμε μέσα σε μία εργάσιμη ημέρα.', sentC: 'Η αίτησή σας ελήφθη. Θα επικοινωνήσουμε μαζί σας όταν ανοίξει κατάλληλη θέση.',
        errCv: 'Επιλέξτε αρχείο PDF ή Word έως 5 MB.',
        sendFail: 'Η αποστολή δεν ολοκληρώθηκε. Δοκιμάστε ξανά σε λίγο ή στείλτε μας email στο',
    },
}[LANG];

// ── Admin images (Supabase → localStorage fallback) ───────────
// supabase-config.js declares `let supabaseClient`, a global lexical
// binding — it is NOT a property of window, so reference it by name.

function getSupabase() {
    try {
        if (typeof initSupabase === 'function' && typeof supabase !== 'undefined') return initSupabase();
    } catch (e) { console.warn('Supabase init:', e); }
    return null;
}

function applyLocalConfig() {
    const stored = localStorage.getItem('mediterra_site_config');
    if (stored) { try { applyImages(JSON.parse(stored)); return; } catch (_) {} }

    const legacy = localStorage.getItem('mediterraData');
    if (legacy) {
        try {
            const d = JSON.parse(legacy);
            if (d?.images?.gallery) d.images.gallery = d.images.gallery.map(g => ({ src: g.url || g.src, alt: g.alt }));
            applyImages(d);
        } catch (_) {}
    }
}

// Local config applies instantly; Supabase (the source of truth) overrides
// it when it answers — supabase-js retries for seconds when offline.
async function loadAdminData() {
    applyLocalConfig();
    const client = getSupabase();
    if (!client) return;
    try {
        const { data, error } = await client.from('site_images').select('*').eq('is_active', true);
        if (error) throw error;
        if (!data?.length) return;
        const cfg = { images: { gallery: [] } };
        data.slice()
            .sort((a, b) => (parseInt(a.image_type.split('-')[1], 10) || 0) - (parseInt(b.image_type.split('-')[1], 10) || 0))
            .forEach(r => {
                if (r.image_type.startsWith('gallery-')) cfg.images.gallery.push({ src: r.image_url, alt: r.alt_text });
                else cfg.images[r.image_type] = r.image_url;
            });
        applyImages(cfg);
    } catch (e) { console.warn('Supabase load:', e); }
}

function applyImages(cfg) {
    const im = cfg?.images;
    if (!im) return;
    if (im.hero) $$('.hero-img').forEach(el => { el.style.backgroundImage = `url('${im.hero}')`; });
    if (im.logo) $$('.logo-img').forEach(img => { img.src = im.logo; });
    if (im.location) $$('.location-img').forEach(img => { img.src = im.location; });
    if (im.method) $$('.method-img').forEach(img => { img.src = im.method; });
    if (im.gallery?.length) {
        const cells = $$('.g-cell');
        im.gallery.forEach((item, i) => {
            const cell = cells[i];
            if (!cell) return;
            const img = $('.g-img', cell);
            const cap = $('.g-overlay span', cell);
            if (img && item.src) img.src = item.src;
            const thumb = $$('.essay-thumbs img')[i];
            if (thumb && item.src) thumb.src = item.src;
            if (item.alt && !/^Gallery image \d+$/.test(item.alt)) {
                if (img) img.alt = item.alt;
                if (cap) cap.textContent = item.alt;
            }
        });
    }
}

// ── Toast + clipboard ─────────────────────────────────────────

let toastTimer;
function toast(msg) {
    const t = $('#toast');
    if (!t) return;
    t.textContent = msg;
    t.classList.add('is-on');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => t.classList.remove('is-on'), 2400);
}

async function copyText(text) {
    try { await navigator.clipboard.writeText(text); return true; }
    catch (_) {
        const ta = Object.assign(document.createElement('textarea'), { value: text });
        ta.style.cssText = 'position:fixed;opacity:0';
        document.body.appendChild(ta); ta.select();
        const ok = document.execCommand('copy');
        ta.remove();
        return ok;
    }
}

// ── Gate: the logo opens like a shell door ────────────────────
// Scrolling parts the doors on every page load.

function initGate() {
    const gate = $('.gate');
    const ready = () => document.body.classList.add('is-ready');
    if (!gate) { ready(); return null; }
    const stage = $('.gate-stage', gate);
    const html = document.documentElement;

    // Plays on every page load; only reduced-motion users skip straight to the hero
    if (reduced) {
        html.classList.add('gate-open');
        stage.style.setProperty('--g', 1);
        ready();
        return null;
    }

    html.classList.add('at-gate');
    return () => {
        const dist = (gate.offsetHeight - innerHeight) * .8;
        const g = clamp(dist > 0 ? scrollY / dist : 1);
        stage.style.setProperty('--g', g.toFixed(4));
        stage.style.setProperty('--pearl', Math.sin(Math.PI * clamp(g * 1.15)).toFixed(3));
        if (g > .7) ready();
        html.classList.toggle('at-gate', g < .85);
    };
}

// ── Navigation, menu, anchors, chapter tracking ───────────────

function initNav() {
    const nav = $('#nav'), burger = $('#burger'), menu = $('#menu');
    if (!nav) return;

    // Stays visible: tucks away only after a long downward run well past
    // the hero, and returns on any small scroll up
    const gate = $('.gate');
    let last = scrollY, down = 0, up = 0;
    addEventListener('scroll', () => {
        const y = scrollY, dy = y - last;
        last = y;
        nav.classList.toggle('is-solid', y > 40);
        if (menu?.classList.contains('is-open')) return;
        if (dy > 0) { down += dy; up = 0; } else { up -= dy; down = 0; }
        const pastHero = y > (gate ? gate.offsetHeight : 0) + innerHeight * .5;
        if (!pastHero) down = 0;   // scrolling through the hero doesn't count
        if (pastHero && down > 900) nav.classList.add('is-hidden');
        if (up > 30 || !pastHero) nav.classList.remove('is-hidden');
    }, { passive: true });

    const setMenu = open => {
        if (!menu || !burger) return;
        menu.classList.toggle('is-open', open);
        menu.setAttribute('aria-hidden', String(!open));
        burger.setAttribute('aria-expanded', String(open));
        document.body.classList.toggle('is-locked', open);
    };
    burger?.addEventListener('click', () => setMenu(!menu.classList.contains('is-open')));
    if (menu) $$('a', menu).forEach(a => a.addEventListener('click', () => setMenu(false)));
    addEventListener('keydown', e => { if (e.key === 'Escape') setMenu(false); });

    $$('a[href^="#"]').forEach(a => a.addEventListener('click', e => {
        const id = a.getAttribute('href');
        const target = id.length > 1 ? $(id) : null;
        if (!target) return;
        e.preventDefault();
        // #top means the hero; land where the doors have fully opened
        let top = target.getBoundingClientRect().top + scrollY - (nav.offsetHeight - 1);
        if (id === '#top') top = document.documentElement.classList.contains('gate-open') ? 0 : (target.offsetHeight - innerHeight) * .82;
        scrollTo({ top: Math.max(0, top), behavior: reduced ? 'auto' : 'smooth' });
    }));

    const sections = $$('main section[id]');
    if (!sections.length) return;
    const io = new IntersectionObserver(entries => entries.forEach(en => {
        if (!en.isIntersecting) return;
        const id = en.target.id;
        $$('.nav-links a').forEach(a => a.classList.toggle('is-active', a.getAttribute('href') === `#${id}`));
    }), { rootMargin: '-45% 0px -50% 0px' });
    sections.forEach(s => io.observe(s));
}

// ── Reveal on scroll + counters ───────────────────────────────

function initReveal() {
    const io = new IntersectionObserver(entries => entries.forEach(en => {
        if (!en.isIntersecting) return;
        en.target.classList.add('in');
        io.unobserve(en.target);
    }), { threshold: .12, rootMargin: '0px 0px -8% 0px' });
    $$('.rv').forEach(el => io.observe(el));

    const cio = new IntersectionObserver(entries => entries.forEach(en => {
        if (!en.isIntersecting) return;
        const el = en.target, to = +el.dataset.to;
        cio.unobserve(el);
        if (reduced || !to) { el.textContent = to; return; }
        const t0 = performance.now(), dur = 1600;
        (function step(now) {
            const p = clamp((now - t0) / dur);
            el.textContent = Math.round((1 - Math.pow(1 - p, 4)) * to);
            if (p < 1) requestAnimationFrame(step);
        })(t0);
    }), { threshold: .6 });
    $$('.count').forEach(el => cio.observe(el));
}

// ── Story: words light up as you read (<em> words in amber) ───

function initStory() {
    const el = $('#storyText');
    if (!el) return null;
    const words = [];
    const frag = document.createDocumentFragment();
    el.childNodes.forEach(node => {
        const accent = node.nodeType === 1;
        node.textContent.split(/(\s+)/).forEach(part => {
            if (!part) return;
            if (/^\s+$/.test(part)) { frag.appendChild(document.createTextNode(part)); return; }
            const s = document.createElement('span');
            s.className = accent ? 'w accent' : 'w';
            s.textContent = part;
            frag.appendChild(s);
            words.push(s);
        });
    });
    el.textContent = '';
    el.appendChild(frag);
    if (reduced) { words.forEach(w => w.classList.add('lit')); return null; }
    return () => {
        const r = el.getBoundingClientRect();
        const p = clamp((innerHeight * .82 - r.top) / (r.height + innerHeight * .35));
        const n = Math.round(p * words.length);
        words.forEach((w, i) => w.classList.toggle('lit', i < n));
    };
}

// ── Pinned photo essay ────────────────────────────────────────
// A tall track with a sticky stage; progress through the track picks
// the active photo. Below 960px it becomes a plain stacked list.

const pinned = () => innerWidth > 960;
const trackProgress = track => {
    const r = track.getBoundingClientRect();
    return clamp(-r.top / (r.height - innerHeight));
};

function initEssay() {
    const track = $('#essayTrack');
    if (!track) return null;
    const stage = $('#essayStage'), cells = $$('.g-cell', track), marks = $$('.essay-index li', track);
    const imgs = cells.map(c => $('.g-img', c)), frames = cells.map(c => $('.g-frame', c));
    const n = cells.length, W = .4;   // each wipe takes the last 40% of the previous photo's scroll
    let cur = -1, mode = '';
    // Thumbnails above the essay jump to that photo, once it has fully wiped in
    $$('.essay-thumbs a').forEach(a => a.addEventListener('click', e => {
        e.preventDefault();
        const i = +a.dataset.jump;
        const top = pinned()
            ? track.getBoundingClientRect().top + scrollY + ((i + .3) / n) * (track.offsetHeight - innerHeight)
            : cells[i].getBoundingClientRect().top + scrollY - 90;
        scrollTo({ top, behavior: reduced ? 'auto' : 'smooth' });
    }));
    return () => {
        if (!pinned()) {
            if (mode !== 'list') {
                mode = 'list';
                cells.forEach((c, i) => { frames[i].style.clipPath = ''; c.classList.add('is-on'); imgs[i].style.transform = ''; imgs[i].style.filter = ''; });
            }
            return;
        }
        mode = 'pin';
        const p = trackProgress(track), u = p * n;
        stage.style.setProperty('--p', p.toFixed(4));
        let active = 0;
        cells.forEach((c, i) => {
            const r = i === 0 ? 1 : clamp((u - (i - W)) / W);          // how far this photo has wiped in
            const next = i < n - 1 ? clamp((u - (i + 1 - W)) / W) : 0;  // how far the next one covers it
            frames[i].style.clipPath = r >= 1 ? 'none' : `inset(${((1 - r) * 100).toFixed(2)}% 0 0 0)`;
            if (!reduced) {
                const life = clamp((u - (i - W)) / (1 + W));            // slow zoom out across its time on screen
                imgs[i].style.transform = `translate3d(0, ${(-7 * next).toFixed(2)}%, 0) scale(${(1.12 - .1 * life).toFixed(4)})`;
                imgs[i].style.filter = next > 0 ? `brightness(${(1 - .45 * next).toFixed(3)})` : '';
            }
            if (r >= .6) active = i;
        });
        if (active === cur) return;
        cur = active;
        cells.forEach((c, i) => c.classList.toggle('is-on', i === active));
        marks.forEach((m, i) => m.classList.toggle('is-on', i === active));
    };
}

// ── Cultivation diagram hotspots ──────────────────────────────

function initHotspots() {
    const d = $('#diagram');
    if (!d) return;
    const spots = $$('.hs', d), notes = $$('.hs-panel p', d);
    const show = i => {
        spots.forEach((s, j) => { s.classList.toggle('is-on', i === j); s.setAttribute('aria-pressed', String(i === j)); });
        notes.forEach((n, j) => n.classList.toggle('is-on', i === j));
    };
    spots.forEach((s, i) => {
        s.addEventListener('click', () => show(i));
        if (finePtr) s.addEventListener('mouseenter', () => show(i));
    });
}

// ── Harvest calendar (knows today's month in Greece) ──────────

function initCalendar() {
    const cal = $('#cal');
    if (!cal) return;
    const months = $$('.cal-m', cal), info = $('#calInfo');
    const status = s => ({ in: T.calIn, maybe: T.calMaybe, out: T.calOut }[s]);
    const now = parseInt(new Intl.DateTimeFormat('en', { timeZone: 'Europe/Athens', month: 'numeric' }).format(new Date()), 10) - 1;
    const nowBtn = months[now];
    nowBtn?.classList.add('is-now');

    const showNow = () => {
        months.forEach(m => m.classList.remove('is-sel'));
        if (!nowBtn) return;
        const s = nowBtn.dataset.s;
        info.textContent = T.calNow(nowBtn.getAttribute('aria-label'), status(s)) + (s === 'out' ? T.calNext : '');
    };
    const show = m => {
        months.forEach(x => x.classList.toggle('is-sel', x === m));
        info.innerHTML = '';
        const b = document.createElement('b');
        b.textContent = `${m.getAttribute('aria-label')}: `;
        info.append(b, status(m.dataset.s));
    };
    months.forEach(m => {
        m.addEventListener('mouseenter', () => show(m));
        m.addEventListener('focus', () => show(m));
        m.addEventListener('click', () => show(m));
    });
    $('.cal-months', cal).addEventListener('mouseleave', showNow);
    showNow();
}

// ── Responsibility pillars ────────────────────────────────────

function initPillars() {
    const pillars = $$('.pillar');
    const open = p => pillars.forEach(x => x.classList.toggle('is-open', x === p));
    pillars.forEach(p => {
        p.addEventListener('mouseenter', () => open(p));
        p.addEventListener('focus', () => open(p));
        p.addEventListener('click', () => open(p));
    });
}

// ── Forms: validate, then send to the Supabase "submit" function ─
// The function saves the submission and emails it to the farm (see
// supabase/SETUP.md). If it can't be reached, the form stays filled in
// and shows a message with an email link as a backup.

const validEmail = v => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v);

function setError(form, name, msg) {
    const input = form.elements[name];
    // Radio groups come back as a RadioNodeList; they never carry errors
    if (!input || typeof input.closest !== 'function') return;
    const wrap = input.closest('.field, .check');
    if (!wrap) return;
    wrap.classList.toggle('is-err', !!msg);
    const err = $('.err', wrap);
    if (err) err.textContent = msg || '';
    input.setAttribute('aria-invalid', msg ? 'true' : 'false');
}

function checkForm(form, rules) {
    let first = null;
    rules.forEach(([name, ok, msg]) => {
        const bad = !ok();
        setError(form, name, bad ? msg : '');
        if (bad && !first) first = form.elements[name];
    });
    if (first) first.focus();
    return !first;
}

function openMail(subject, body) {
    toast(T.opening);
    window.location.href = `mailto:${EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}

// Mark when each form was first touched (the function ignores instant bot posts)
function stampForm(form) {
    const mark = () => { if (!form.dataset.started) form.dataset.started = String(Date.now()); };
    form.addEventListener('focusin', mark);
    form.addEventListener('input', mark);
}

async function sendForm(form, kind, fallback, thanks) {
    const btn = $('button[type="submit"]', form);
    const label = btn.textContent;
    btn.disabled = true; btn.textContent = T.sending;
    const fd = new FormData(form);
    fd.set('form', kind);
    fd.set('language', LANG);
    fd.set('started', form.dataset.started || '');
    try {
        if (typeof SUPABASE_CONFIG === 'undefined') throw new Error('no config');
        const res = await fetch(`${SUPABASE_CONFIG.url}/functions/v1/submit`, {
            method: 'POST',
            headers: { Authorization: `Bearer ${SUPABASE_CONFIG.anonKey}`, apikey: SUPABASE_CONFIG.anonKey },
            body: fd,
        });
        if (!res.ok) throw new Error(`status ${res.status}`);
        const done = document.createElement('div');
        done.className = 'form-done';
        done.setAttribute('role', 'status');
        done.innerHTML = '<span class="form-done-mark" aria-hidden="true">&check;</span><h3></h3><p></p>';
        $('h3', done).textContent = T.sentT;
        $('p', done).textContent = thanks;
        form.replaceWith(done);
        done.scrollIntoView({ block: 'center', behavior: reduced ? 'auto' : 'smooth' });
    } catch (err) {
        // Stay on the page with the details intact, and offer email as a backup
        console.warn('Form could not be sent:', err);
        btn.disabled = false; btn.textContent = label;
        let note = $('.form-fail', form);
        if (!note) {
            note = document.createElement('p');
            note.className = 'form-fail';
            note.setAttribute('role', 'alert');
            $('.form-actions', form).after(note);
        }
        note.innerHTML = '';
        const a = document.createElement('a');
        a.href = '#'; a.textContent = EMAIL;
        a.addEventListener('click', e => { e.preventDefault(); fallback(); });
        note.append(T.sendFail + ' ', a, '.');
    }
}

function initPartnerForm() {
    const form = $('#partnerForm');
    if (!form) return;
    const vol = $('#vol'), out = $('#volOut'), list = $('#briefList');
    const date = $('#briefDate');
    if (date) date.textContent = new Date().toLocaleDateString(LANG === 'el' ? 'el-GR' : 'en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
    const fmt = v => `${Number(v).toLocaleString(LANG === 'el' ? 'el-GR' : 'en-GB')} kg`;
    let prev = {};

    const read = () => {
        const f = form.elements;
        return {
            company: f.company.value.trim(), country: f.country.value.trim(), email: f.email.value.trim(),
            type: form.querySelector('input[name="business_type"]:checked')?.value || '',
            volume: `${fmt(vol.value)} ${T.perWeek}`, notes: f.requirements.value.trim(),
        };
    };

    const render = () => {
        out.textContent = fmt(vol.value);
        vol.style.setProperty('--fill', `${((vol.value - vol.min) / (vol.max - vol.min)) * 100}%`);
        const r = read();
        const rows = [[T.bCompany, r.company], [T.bCountry, r.country], [T.bType, r.type], [T.bVolume, r.volume], [T.bEmail, r.email], [T.bNotes, r.notes]];
        list.textContent = '';
        rows.forEach(([k, v]) => {
            const row = document.createElement('div');
            const dt = document.createElement('dt'); dt.textContent = k;
            const dd = document.createElement('dd');
            dd.textContent = v || T.notGiven;
            if (!v) dd.classList.add('empty');
            else if (prev[k] !== undefined && prev[k] !== v) dd.classList.add('flash');
            row.append(dt, dd);
            list.appendChild(row);
        });
        prev = Object.fromEntries(rows);
    };

    form.addEventListener('input', e => { if (e.target.name) setError(form, e.target.name, ''); render(); });
    form.addEventListener('change', e => { if (e.target.name) setError(form, e.target.name, ''); render(); });
    form.addEventListener('submit', e => {
        e.preventDefault();
        const r = read();
        const ok = checkForm(form, [
            ['company', () => r.company, T.errCompany],
            ['email', () => validEmail(r.email), T.errEmail],
        ]);
        if (!ok) return;
        const blank = v => v || T.notGiven;
        sendForm(form, 'partnership',
            () => openMail(T.pSubject(r.company, r.type), T.pBody({ ...r, country: blank(r.country), notes: blank(r.notes) })),
            T.sentP);
    });
    stampForm(form);
    render();
}

function initCareersForm() {
    const form = $('#careersForm');
    if (!form) return;
    form.addEventListener('submit', e => {
        e.preventDefault();
        const f = form.elements;
        const r = {
            name: f.full_name.value.trim(), email: f.email.value.trim(), phone: f.phone.value.trim() || T.notGiven,
            interest: form.querySelector('input[name="interest"]:checked')?.value || '', about: f.about.value.trim() || T.notGiven,
        };
        const cv = f.cv?.files?.[0];
        const cvOk = !cv || (cv.size <= 5 * 1024 * 1024 && /\.(pdf|docx?)$/i.test(cv.name));
        const ok = checkForm(form, [
            ['full_name', () => r.name, T.errName],
            ['email', () => validEmail(r.email), T.errEmail],
            ['cv', () => cvOk, T.errCv],
            ['consent', () => f.consent.checked, T.errConsent],
        ]);
        if (ok) sendForm(form, 'careers', () => openMail(T.cSubject(r.name, r.interest), T.cBody(r)), T.sentC);
    });
    stampForm(form);
    // Clear an error as soon as it is fixed
    form.addEventListener('input', e => { if (e.target.name) setError(form, e.target.name, ''); });
    form.addEventListener('change', e => { if (e.target.name) setError(form, e.target.name, ''); });
}

// ── Copy buttons ───────────────────────────────

function initContact() {
    $$('.copy[data-copy]').forEach(b => b.addEventListener('click', async () => {
        if (!(await copyText(b.dataset.copy))) return toast(T.copyFail);
        b.classList.add('done'); b.textContent = T.copiedBtn;
        toast(T.copied);
        setTimeout(() => { b.classList.remove('done'); b.textContent = T.copy; }, 1800);
    }));

}

// ── Insights filters ──────────────────────────────────────────

function initFilters() {
    const bar = $('#filters');
    if (!bar) return;
    const btns = $$('button', bar), arts = $$('.art[data-cat]');
    btns.forEach(b => b.addEventListener('click', () => {
        const cat = b.dataset.filter;
        btns.forEach(x => x.classList.toggle('is-on', x === b));
        arts.forEach(a => a.classList.toggle('is-hidden', cat !== 'all' && a.dataset.cat !== cat));
    }));
}

// ── One scroll-linked frame for everything that tracks scroll

function initScrollFrame(fns) {
    const run = fns.filter(Boolean);
    let ticking = false;
    const frame = () => { ticking = false; run.forEach(fn => fn()); };
    const req = () => { if (!ticking) { ticking = true; requestAnimationFrame(frame); } };
    addEventListener('scroll', req, { passive: true });
    addEventListener('resize', req);
    frame();
}

// ── Boot ──────────────────────────────────────────────────────

document.addEventListener('DOMContentLoaded', () => {
    loadAdminData().catch(e => console.warn('Admin images:', e));
    const gate = initGate();
    initNav();
    initReveal();
    initHotspots();
    initCalendar();
    initPillars();
    initPartnerForm();
    initCareersForm();
    initContact();
    initFilters();
    initScrollFrame([gate, initStory(), initEssay()]);
});
