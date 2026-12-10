(() => {
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

    // Nav: shadow on scroll + mobile menu
    const nav = document.getElementById('nav');
    const burger = document.getElementById('burger');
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
    document.querySelectorAll('#navLinks a').forEach(a => a.addEventListener('click', closeMenu));

    // Hero feed: duplicate each column so the loop is seamless
    document.querySelectorAll('.feed-col').forEach((col, i) => {
        const track = document.createElement('div');
        track.className = 'feed-track';
        const items = [...col.children];
        items.forEach(el => track.appendChild(el));
        items.forEach(el => track.appendChild(el.cloneNode(true)));
        track.style.animationDuration = (col.dataset.speed || 40) + 's';
        if (i % 2) track.style.animationDirection = 'reverse';
        col.appendChild(track);
    });

    // Buzzbee hive: 52 cells
    const hive = document.getElementById('hive');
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

    // Reveal on scroll
    const targets = document.querySelectorAll('.reveal');
    if (reduce || !('IntersectionObserver' in window)) {
        targets.forEach(t => t.classList.add('in'));
    } else {
        const io = new IntersectionObserver(entries => {
            entries.forEach(e => {
                if (!e.isIntersecting) return;
                const sibs = [...e.target.parentElement.children].filter(c => c.classList.contains('reveal'));
                e.target.style.transitionDelay = Math.min(sibs.indexOf(e.target), 5) * 70 + 'ms';
                e.target.classList.add('in');
                io.unobserve(e.target);
            });
        }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });
        targets.forEach(t => io.observe(t));
    }

    // Agent log: lines appear one at a time when the window scrolls into view
    const log = document.getElementById('log');
    if (log && !reduce && 'IntersectionObserver' in window) {
        const lines = [...log.children];
        lines.forEach(l => l.classList.add('wait'));
        new IntersectionObserver((entries, o) => {
            if (!entries[0].isIntersecting) return;
            lines.forEach((l, i) => setTimeout(() => l.classList.remove('wait'), 350 + i * 420));
            o.disconnect();
        }, { threshold: 0.4 }).observe(log);
    }

    // Copy email
    const copy = document.getElementById('copy');
    if (copy) {
        copy.addEventListener('click', async () => {
            const label = copy.querySelector('span');
            try {
                await navigator.clipboard.writeText(copy.dataset.email);
                label.textContent = 'Copied';
            } catch {
                location.href = 'mailto:' + copy.dataset.email;
            }
            setTimeout(() => (label.textContent = 'Copy'), 1800);
        });
    }
})();
