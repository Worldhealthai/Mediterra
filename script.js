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
// First visit per session: scroll parts the doors. Repeat visits and
// reduced motion skip straight to the hero.

function initGate() {
    const gate = $('.gate');
    const ready = () => document.body.classList.add('is-ready');
    if (!gate) { ready(); return null; }
    const stage = $('.gate-stage', gate);
    const html = document.documentElement;

    let seen = false;
    try { seen = sessionStorage.getItem('mf_gate') === '1'; } catch (_) {}
    if (seen || reduced) {
        html.classList.add('gate-open');
        stage.style.setProperty('--g', 1);
        ready();
        return null;
    }

    html.classList.add('at-gate');
    let done = false;
    return () => {
        const dist = (gate.offsetHeight - innerHeight) * .8;
        const g = clamp(dist > 0 ? scrollY / dist : 1);
        stage.style.setProperty('--g', g.toFixed(4));
        stage.style.setProperty('--pearl', Math.sin(Math.PI * clamp(g * 1.15)).toFixed(3));
        if (g > .7) ready();
        html.classList.toggle('at-gate', g < .85);
        if (g >= 1 && !done) { done = true; try { sessionStorage.setItem('mf_gate', '1'); } catch (_) {} }
    };
}

// ── Cursor + magnetic buttons ─────────────────────────────────

function initCursor() {
    if (!finePtr || reduced) return;
    const cur = $('#cursor'), label = $('#cursorLabel');
    if (!cur) return;
    document.documentElement.classList.add('has-cursor');

    let x = -100, y = -100, cx = x, cy = y, seen = false;
    cur.classList.add('is-hidden');
    addEventListener('mousemove', e => {
        x = e.clientX; y = e.clientY;
        if (!seen) { seen = true; cx = x; cy = y; cur.classList.remove('is-hidden'); }
    }, { passive: true });
    document.addEventListener('mouseleave', () => cur.classList.add('is-hidden'));
    document.addEventListener('mouseenter', () => { if (seen) cur.classList.remove('is-hidden'); });
    (function loop() {
        cx += (x - cx) * .2; cy += (y - cy) * .2;
        cur.style.transform = `translate3d(${cx}px,${cy}px,0)`;
        requestAnimationFrame(loop);
    })();

    document.addEventListener('mouseover', e => {
        const lab = e.target.closest('[data-cursor]');
        const link = e.target.closest('a, button, label, input[type="range"]');
        cur.classList.toggle('is-label', !!lab);
        cur.classList.toggle('is-link', !lab && !!link);
        label.textContent = lab ? lab.dataset.cursor : '';
    });

    $$('.magnetic').forEach(el => {
        el.addEventListener('mousemove', e => {
            const r = el.getBoundingClientRect();
            el.style.transform = `translate(${(e.clientX - r.left - r.width / 2) * .22}px, ${(e.clientY - r.top - r.height / 2) * .3}px)`;
        });
        el.addEventListener('mouseleave', () => { el.style.transform = ''; });
    });
}

// ── Navigation, menu, anchors, chapter tracking ───────────────

function initNav() {
    const nav = $('#nav'), burger = $('#burger'), menu = $('#menu');
    if (!nav) return;

    let last = scrollY;
    addEventListener('scroll', () => {
        const y = scrollY;
        nav.classList.toggle('is-solid', y > 40);
        if (!menu?.classList.contains('is-open')) nav.classList.toggle('is-hidden', y > last && y > 300);
        last = y;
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

    const rail = $('.rail');
    const sections = $$('main section[id]');
    if (!sections.length) return;
    const io = new IntersectionObserver(entries => entries.forEach(en => {
        if (!en.isIntersecting) return;
        const id = en.target.id;
        $$('.rail a').forEach(a => a.classList.toggle('is-active', a.dataset.target === id));
        $$('.nav-links a').forEach(a => a.classList.toggle('is-active', a.getAttribute('href') === `#${id}`));
        rail?.classList.toggle('is-visible', id !== 'top');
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

// ── Hero: animated sea currents ───────────────────────────────

function initCurrents() {
    const cv = $('#currents');
    if (!cv) return;
    const ctx = cv.getContext('2d');
    let w, h, visible = true, mx = -9999, my = -9999, t = 0;

    const size = () => {
        const dpr = Math.min(devicePixelRatio || 1, 2);
        w = cv.offsetWidth; h = cv.offsetHeight;
        cv.width = w * dpr; cv.height = h * dpr;
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    size();
    addEventListener('resize', size);
    addEventListener('pointermove', e => {
        const r = cv.getBoundingClientRect();
        mx = e.clientX - r.left; my = e.clientY - r.top;
    }, { passive: true });
    new IntersectionObserver(([en]) => { visible = en.isIntersecting; }).observe(cv);

    const LINES = 18;
    const draw = () => {
        ctx.clearRect(0, 0, w, h);
        for (let i = 0; i < LINES; i++) {
            const base = h * (.3 + (i / LINES) * .62);
            const amp = 10 + i * 1.4;
            const amber = i % 6 === 3;
            ctx.beginPath();
            for (let x = -20; x <= w + 20; x += 14) {
                const dx = x - mx, dy = base - my;
                const pull = Math.exp(-(dx * dx + dy * dy) / 26000) * 46;
                const y = base + Math.sin(x * .0042 + t * (.6 + i * .03) + i) * amp + Math.sin(x * .0011 - t * .25 + i * .5) * amp * .9 - pull;
                x === -20 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
            }
            ctx.strokeStyle = amber ? 'rgba(233,162,59,.28)' : `rgba(237,231,220,${.04 + (i / LINES) * .07})`;
            ctx.lineWidth = amber ? 1.2 : 1;
            ctx.stroke();
        }
    };

    if (reduced) { draw(); return; }
    (function loop() {
        if (visible && !document.hidden) { t += .012; draw(); }
        requestAnimationFrame(loop);
    })();
}

// ── Marquee: drifts, speeds up with scroll velocity ───────────

function initMarquee() {
    const track = $('#marquee');
    if (!track || reduced) return;
    let x = 0, lastY = scrollY, vel = 0;
    (function loop() {
        const dy = scrollY - lastY; lastY = scrollY;
        vel += (Math.abs(dy) * .25 - vel) * .1;
        x -= .6 + vel;
        const half = track.scrollWidth / 2;
        if (-x >= half) x += half;
        track.style.transform = `translate3d(${x}px,0,0)`;
        requestAnimationFrame(loop);
    })();
}

// ── Pinned sequences (photo essay, cultivation stages) ────────
// A tall track with a sticky stage; progress through the track picks
// the active item. Below 960px both become plain stacked lists.

const pinned = () => innerWidth > 960;
const trackProgress = track => {
    const r = track.getBoundingClientRect();
    return clamp(-r.top / (r.height - innerHeight));
};

function initEssay() {
    const track = $('#essayTrack');
    if (!track) return null;
    const stage = $('#essayStage'), cells = $$('.g-cell', track), marks = $$('.essay-index li', track);
    let cur = -1;
    return () => {
        if (!pinned()) { if (cur !== -2) { cur = -2; cells.forEach(c => c.classList.remove('is-on', 'is-past')); } return; }
        const p = trackProgress(track);
        stage.style.setProperty('--p', p.toFixed(4));
        const idx = Math.min(cells.length - 1, Math.floor(p * cells.length));
        if (idx === cur) return;
        cur = idx;
        cells.forEach((c, i) => { c.classList.toggle('is-on', i === idx); c.classList.toggle('is-past', i < idx); });
        marks.forEach((m, i) => m.classList.toggle('is-on', i === idx));
        stage.style.setProperty('--glow', cells[idx].dataset.glow || '#8FD3DE');
    };
}

function initDescent() {
    const track = $('#descentTrack');
    if (!track) return null;
    const host = track.closest('section');
    const steps = $$('.dstep', track), num = $('#stageNum'), g = $('#clusters');
    const COUNT = 12;
    for (let i = 0; i < COUNT; i++) {
        const y = 40 + i * 38, side = i % 2 ? 1 : -1;
        g.insertAdjacentHTML('beforeend',
            `<g style="transform:scale(0)"><ellipse cx="${60 + side * 12}" cy="${y}" rx="7" ry="13" transform="rotate(${side * 24} ${60 + side * 12} ${y})"/>` +
            `<ellipse cx="${60 + side * 22}" cy="${y + 8}" rx="6" ry="11" transform="rotate(${side * 40} ${60 + side * 22} ${y + 8})"/>` +
            `<ellipse cx="${60 + side * 4}" cy="${y + 14}" rx="5" ry="10" transform="rotate(${side * 10} ${60 + side * 4} ${y + 14})"/></g>`);
    }
    const clusters = $$('g', g);
    let cur = -1;
    return () => {
        const p = pinned() ? trackProgress(track) : 1;
        host.style.setProperty('--p', p.toFixed(4));
        clusters.forEach((c, i) => { c.style.transform = `scale(${clamp((p * 1.12 - i / COUNT) * 5)})`; });
        const idx = Math.min(steps.length - 1, Math.floor(p * steps.length));
        if (idx === cur) return;
        cur = idx;
        steps.forEach((s, i) => { s.classList.toggle('is-on', i === idx); s.classList.toggle('is-past', i < idx); });
        num.textContent = String(idx + 1).padStart(2, '0');
    };
}

// ── Origin: history timeline ──────────────────────────────────

function initEras() {
    const box = $('#eras');
    if (!box) return;
    const tabs = $$('.era', box), figs = $$('.era-fig', box);
    const select = i => {
        tabs.forEach((t, j) => { t.setAttribute('aria-selected', String(i === j)); t.tabIndex = i === j ? 0 : -1; });
        figs.forEach((f, j) => f.classList.toggle('is-on', i === j));
    };
    tabs.forEach((t, i) => {
        t.addEventListener('click', () => select(i));
        t.addEventListener('keydown', e => {
            const k = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key];
            if (!k) return;
            e.preventDefault();
            const n = (i + k + tabs.length) % tabs.length;
            select(n); tabs[n].focus();
        });
    });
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

// ── Forms: validate, then open a pre-filled email ─────────────
// Nothing is sent from the page. When Supabase tables exist (see the
// README in the design hand-off), swap openMail() for an insert.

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
            ['consent', () => form.elements.consent.checked, T.errConsent],
        ]);
        if (!ok) return;
        const blank = v => v || T.notGiven;
        openMail(T.pSubject(r.company, r.type), T.pBody({ ...r, country: blank(r.country), notes: blank(r.notes) }));
    });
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
        const ok = checkForm(form, [
            ['full_name', () => r.name, T.errName],
            ['email', () => validEmail(r.email), T.errEmail],
            ['consent', () => f.consent.checked, T.errConsent],
        ]);
        if (ok) openMail(T.cSubject(r.name, r.interest), T.cBody(r));
    });
    // Clear an error as soon as it is fixed
    form.addEventListener('input', e => { if (e.target.name) setError(form, e.target.name, ''); });
    form.addEventListener('change', e => { if (e.target.name) setError(form, e.target.name, ''); });
}

// ── Copy buttons + Athens clock ───────────────────────────────

function initContact() {
    $$('.copy[data-copy]').forEach(b => b.addEventListener('click', async () => {
        if (!(await copyText(b.dataset.copy))) return toast(T.copyFail);
        b.classList.add('done'); b.textContent = T.copiedBtn;
        toast(T.copied);
        setTimeout(() => { b.classList.remove('done'); b.textContent = T.copy; }, 1800);
    }));

    const clocks = $$('.athens-time');
    if (!clocks.length) return;
    const fmt = new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Athens', hour: '2-digit', minute: '2-digit' });
    const tick = () => { const s = fmt.format(new Date()); clocks.forEach(c => { c.textContent = s; }); };
    tick();
    setInterval(tick, 15000);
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

// ── One scroll-linked frame for everything that tracks scroll ─

function initScrollFrame(fns) {
    const bar = $('#progressBar');
    const run = fns.filter(Boolean);
    let ticking = false;
    const frame = () => {
        ticking = false;
        const max = document.documentElement.scrollHeight - innerHeight;
        if (bar) bar.style.transform = `scaleX(${max > 0 ? scrollY / max : 0})`;
        run.forEach(fn => fn());
    };
    const req = () => { if (!ticking) { ticking = true; requestAnimationFrame(frame); } };
    addEventListener('scroll', req, { passive: true });
    addEventListener('resize', req);
    frame();
}

// ── Boot ──────────────────────────────────────────────────────

document.addEventListener('DOMContentLoaded', () => {
    loadAdminData().catch(e => console.warn('Admin images:', e));
    const gate = initGate();
    initCursor();
    initNav();
    initReveal();
    initCurrents();
    initMarquee();
    initEras();
    initHotspots();
    initCalendar();
    initPillars();
    initPartnerForm();
    initCareersForm();
    initContact();
    initFilters();
    initScrollFrame([gate, initStory(), initEssay(), initDescent()]);
});
