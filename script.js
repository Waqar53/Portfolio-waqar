(() => {
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const $ = (s, r = document) => r.querySelector(s);
    const $$ = (s, r = document) => [...r.querySelectorAll(s)];
    const lang = () => document.documentElement.lang || 'en';
    const T = k => (window.t ? window.t(k) : k);

    // Nav: shadow on scroll + mobile menu
    const nav = $('#nav');
    const burger = $('#burger');
    const onScroll = () => nav.classList.toggle('scrolled', scrollY > 12);
    addEventListener('scroll', onScroll, { passive: true });
    onScroll();
    const closeMenu = () => {
        nav.classList.remove('open');
        burger.setAttribute('aria-expanded', 'false');
    };
    burger.addEventListener('click', () => {
        const open = nav.classList.toggle('open');
        burger.setAttribute('aria-expanded', String(open));
    });
    $$('#navLinks a').forEach(a => a.addEventListener('click', closeMenu));

    // Hero feed: duplicate each column so the loop is seamless
    $$('.feed-col').forEach((col, i) => {
        const track = document.createElement('div');
        track.className = 'feed-track';
        const items = [...col.children];
        items.forEach(el => track.appendChild(el));
        items.forEach(el => track.appendChild(el.cloneNode(true)));
        track.style.animationDuration = (col.dataset.speed || 40) + 's';
        if (i % 2) track.style.animationDirection = 'reverse';
        col.appendChild(track);
    });

    // Buzzbee hive: 52 cells, one per agent
    const hive = $('#hive');
    if (hive) {
        const kinds = ['', '', '', 'on', 'amber', 'blue'];
        for (let i = 0; i < 52; i++) {
            const c = document.createElement('i');
            const k = kinds[(i * 7 + 3) % kinds.length];
            if (k) c.className = k;
            c.style.animationDelay = ((i * 137) % 2400) + 'ms';
            hive.appendChild(c);
        }
    }

    // Count-up numbers. The real figure stays in the page until a card is revealed, so nothing ever shows "0"
    // to a visitor who scrolls fast, to search engines or to link previews.
    const counts = $$('.count');
    const fmtN = (n, d = 0) => new Intl.NumberFormat('en-US', { minimumFractionDigits: d, maximumFractionDigits: d }).format(n);
    const finish = el => { el.textContent = fmtN(+el.dataset.to, +(el.dataset.dec || 0)); el.dataset.done = '1'; };
    const countUp = el => {
        if (el.dataset.started) return;
        el.dataset.started = '1';
        const to = +el.dataset.to;
        const t0 = performance.now();
        const dur = 1500;
        const dec = +(el.dataset.dec || 0);
        const k = Math.pow(10, dec);
        el.textContent = fmtN(0, dec);
        const step = now => {
            const p = Math.min(1, (now - t0) / dur);
            el.textContent = fmtN(Math.round(to * k * (1 - Math.pow(1 - p, 3))) / k, dec);
            if (p < 1) requestAnimationFrame(step); else finish(el);
        };
        requestAnimationFrame(step);
        setTimeout(() => finish(el), dur + 400); // safety net if animation frames are paused (background tab)
    };

    // Reveal on scroll (and start any counters inside the revealed card)
    const targets = $$('.reveal');
    if (reduce || !('IntersectionObserver' in window)) {
        targets.forEach(t => t.classList.add('in'));
        counts.forEach(finish);
    } else {
        const io = new IntersectionObserver(entries => {
            entries.forEach(e => {
                if (!e.isIntersecting) return;
                const sibs = [...e.target.parentElement.children].filter(c => c.classList.contains('reveal'));
                e.target.style.transitionDelay = Math.min(sibs.indexOf(e.target), 5) * 70 + 'ms';
                e.target.classList.add('in');
                $$('.count', e.target).forEach(countUp);
                io.unobserve(e.target);
            });
        }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });
        targets.forEach(t => io.observe(t));
    }

    // Agent log: lines appear one at a time when the window scrolls into view
    const log = $('#log');
    if (log && !reduce && 'IntersectionObserver' in window) {
        const lines = [...log.children];
        lines.forEach(l => l.classList.add('wait'));
        new IntersectionObserver((entries, o) => {
            if (!entries[0].isIntersecting) return;
            lines.forEach((l, i) => setTimeout(() => l.classList.remove('wait'), 350 + i * 420));
            o.disconnect();
        }, { threshold: 0.4 }).observe(log);
    }

    // Deep-dive tabs
    const tabs = $$('.tabs [role="tab"]');
    const show = (tab, focus) => {
        tabs.forEach(t => {
            const on = t === tab;
            t.setAttribute('aria-selected', String(on));
            t.tabIndex = on ? 0 : -1;
            const panel = document.getElementById(t.getAttribute('aria-controls'));
            if (panel) panel.hidden = !on;
        });
        if (focus) tab.focus();
    };
    tabs.forEach((tab, i) => {
        tab.addEventListener('click', () => show(tab));
        tab.addEventListener('keydown', e => {
            const keys = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: tabs.length - 1 };
            if (!(e.key in keys)) return;
            e.preventDefault();
            show(tabs[(keys[e.key] + tabs.length) % tabs.length], true);
        });
    });

    // World clocks
    const region = (cc, l) => {
        try { return new Intl.DisplayNames([l], { type: 'region' }).of(cc); } catch (e) { return null; }
    };
    const renderClocks = () => {
        const l = lang();
        const now = new Date();
        $$('.clock').forEach(c => {
            const timeZone = c.dataset.tz || undefined;
            try {
                $('.time', c).textContent = new Intl.DateTimeFormat(l, { hour: '2-digit', minute: '2-digit', hourCycle: 'h23', timeZone }).format(now);
                $('.day', c).textContent = new Intl.DateTimeFormat(l, { weekday: 'long', timeZone }).format(now);
                const h = parseInt(new Intl.DateTimeFormat('en-GB', { hour: 'numeric', hourCycle: 'h23', timeZone }).format(now), 10);
                c.classList.toggle('night', h < 7 || h >= 19);
            } catch (e) { return; }
            if (c.dataset.cc) {
                const name = region(c.dataset.cc, l);
                if (name) $('.country', c).textContent = name;
            }
        });
    };
    renderClocks();
    setInterval(renderClocks, 20000);

    // Videos: muted loops play only while on screen and download nothing until they are near the viewport.
    // The phone-call demos have sound, so they keep normal controls and never autoplay.
    const loops = $$('video[data-autoplay]');
    if (reduce) loops.forEach(v => { v.controls = true; });
    else if ('IntersectionObserver' in window) {
        const vio = new IntersectionObserver(entries => entries.forEach(e => {
            const v = e.target;
            if (e.isIntersecting) { v.preload = 'auto'; const p = v.play(); if (p) p.catch(() => {}); }
            else if (!v.paused) v.pause();
        }), { threshold: 0.35 });
        loops.forEach(v => vio.observe(v));
    }
    const talkies = $$('video[controls]');
    talkies.forEach(v => v.addEventListener('play', () => talkies.forEach(o => { if (o !== v && !o.paused) o.pause(); })));

    // Insight charts: country names in the page language, and a tooltip with the exact figure and share
    const renderCountries = () => {
        const l = lang();
        $$('.bars li[data-cc]').forEach(li => {
            const name = region(li.dataset.cc, l);
            if (name) $('.bl', li).textContent = name;
        });
    };
    renderCountries();
    const tip = document.createElement('div');
    tip.className = 'tip';
    tip.hidden = true;
    tip.setAttribute('role', 'tooltip');
    document.body.appendChild(tip);
    const hideTip = () => { tip.hidden = true; };
    $$('.bars').forEach(list => {
        const total = +list.dataset.total;
        const unit = list.dataset.unit;
        $$('li', list).forEach(li => {
            const show = () => {
                const v = +li.dataset.v;
                tip.innerHTML = '<b>' + fmtN(v) + '</b> ' + T(unit) + ' · ' + fmtN(v / total * 100, 1) + '%';
                const r = $('.bt', li).getBoundingClientRect();
                tip.style.left = Math.max(90, Math.min(innerWidth - 90, r.left + r.width / 2)) + 'px';
                tip.style.top = r.top + 'px';
                tip.hidden = false;
            };
            li.addEventListener('mouseenter', show);
            li.addEventListener('focus', show);
            li.addEventListener('mouseleave', hideTip);
            li.addEventListener('blur', hideTip);
        });
    });
    addEventListener('scroll', hideTip, { passive: true });

    // Copy email
    const copy = $('#copy');
    const label = $('#copyLabel');
    if (copy && label) {
        label.textContent = T('js.copy');
        copy.addEventListener('click', async () => {
            try {
                await navigator.clipboard.writeText(copy.dataset.email);
                label.textContent = T('js.copied');
            } catch (e) {
                location.href = 'mailto:' + copy.dataset.email;
            }
            setTimeout(() => (label.textContent = T('js.copy')), 1800);
        });
    }

    // Re-render language-dependent bits when the page language changes
    document.addEventListener('langchange', () => {
        renderClocks();
        renderCountries();
        if (label) label.textContent = T('js.copy');
    });
})();
