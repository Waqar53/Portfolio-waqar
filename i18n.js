/* Page translation.
   The language is picked in <head> (?lang=, then a saved choice, then the browser's languages; anything
   unsupported, Hindi included, stays English). This file swaps every [data-i18n] element to that language,
   runs the language menu and the "shown in your language" toast. */
(() => {
    const LANGS = { en: 'English', de: 'Deutsch', fr: 'Français', es: 'Español', it: 'Italiano', nl: 'Nederlands', pt: 'Português', pl: 'Polski', sv: 'Svenska' };
    // Language names as written inside a sentence (lowercase where that language's grammar wants it)
    const INLINE = { es: 'español', fr: 'français', it: 'italiano', pt: 'português', pl: 'polski', sv: 'svenska' };
    const html = document.documentElement;
    const swiss = !!window.__ch; // Swiss German readers get "ss" instead of "ß"
    const metaDesc = document.querySelector('meta[name="description"]');

    // English originals, read from the page itself
    const orig = { 'meta.title': document.title, 'meta.desc': metaDesc ? metaDesc.content : '' };
    document.querySelectorAll('[data-i18n]').forEach(el => {
        const k = el.dataset.i18n;
        if (!(k in orig)) orig[k] = el.innerHTML;
    });
    document.querySelectorAll('[data-i18n-aria]').forEach(el => {
        const k = el.dataset.i18nAria;
        if (!(k in orig)) orig[k] = el.getAttribute('aria-label');
    });

    let current = 'en';
    let dict = {};
    const t = k => {
        const v = current !== 'en' && dict[k] != null ? dict[k] : (orig[k] != null ? orig[k] : k);
        return current === 'de' && swiss ? v.replace(/ß/g, 'ss') : v;
    };
    window.t = t;

    function apply(lang, d) {
        current = lang;
        dict = d || {};
        document.querySelectorAll('[data-i18n]').forEach(el => {
            const v = t(el.dataset.i18n);
            if (el.innerHTML !== v) el.innerHTML = v;
        });
        document.querySelectorAll('[data-i18n-aria]').forEach(el => el.setAttribute('aria-label', t(el.dataset.i18nAria)));
        document.title = t('meta.title');
        if (metaDesc) metaDesc.content = t('meta.desc');
        html.lang = lang === 'de' && swiss ? 'de-CH' : lang;
        const code = document.getElementById('langCode');
        if (code) code.textContent = lang.toUpperCase();
        document.querySelectorAll('#langMenu [data-lang]').forEach(b => b.setAttribute('aria-checked', String(b.dataset.lang === lang)));
        document.querySelectorAll('#footLangs [data-lang]').forEach(a => {
            if (a.dataset.lang === lang) a.setAttribute('aria-current', 'true');
            else a.removeAttribute('aria-current');
        });
        html.classList.remove('i18n-wait');
        document.dispatchEvent(new CustomEvent('langchange', { detail: { lang } }));
    }

    const cache = {};
    const load = lang => {
        if (lang === 'en') return Promise.resolve({});
        if (!cache[lang]) {
            cache[lang] = fetch('i18n/' + lang + '.json').then(r => {
                if (!r.ok) throw new Error('HTTP ' + r.status);
                return r.json();
            });
            cache[lang].catch(() => delete cache[lang]);
        }
        return cache[lang];
    };
    const save = lang => { try { localStorage.setItem('lang', lang); } catch (e) { /* private mode */ } };
    const setLang = (lang, persist) => load(lang)
        .then(d => { apply(lang, d); if (persist) save(lang); })
        .catch(() => apply('en', {}));
    window.setLang = setLang;

    /* ---- Toast: tells visitors the page switched to their language, with a way back to English ---- */
    const toast = document.getElementById('toast');
    let toastTimer;
    const hideToast = () => { if (toast) toast.hidden = true; clearTimeout(toastTimer); };
    const showToast = lang => {
        if (!toast) return;
        document.getElementById('toastMsg').innerHTML = t('js.toast').replace('{lang}', INLINE[lang] || LANGS[lang]);
        toast.hidden = false;
        toastTimer = setTimeout(hideToast, 9000);
    };
    if (toast) {
        document.getElementById('toastEn').addEventListener('click', () => { hideToast(); setLang('en', true); });
        document.getElementById('toastX').addEventListener('click', hideToast);
    }

    /* ---- Language menu ---- */
    const btn = document.getElementById('langBtn');
    const menu = document.getElementById('langMenu');
    if (btn && menu) {
        menu.innerHTML = Object.entries(LANGS).map(([c, n]) =>
            `<li role="none"><button type="button" role="menuitemradio" data-lang="${c}" lang="${c}" aria-checked="false">${n}<small>${c.toUpperCase()}</small></button></li>`
        ).join('');
        const items = () => [...menu.querySelectorAll('button')];
        const open = show => {
            menu.hidden = !show;
            btn.setAttribute('aria-expanded', String(show));
            if (show) (menu.querySelector('[aria-checked="true"]') || items()[0]).focus();
        };
        btn.addEventListener('click', e => { e.stopPropagation(); open(menu.hidden); });
        menu.addEventListener('click', e => {
            const b = e.target.closest('[data-lang]');
            if (!b) return;
            open(false);
            btn.focus();
            hideToast();
            setLang(b.dataset.lang, true);
        });
        menu.addEventListener('keydown', e => {
            const list = items();
            const i = list.indexOf(document.activeElement);
            if (e.key === 'ArrowDown') { e.preventDefault(); list[(i + 1) % list.length].focus(); }
            if (e.key === 'ArrowUp') { e.preventDefault(); list[(i - 1 + list.length) % list.length].focus(); }
            if (e.key === 'Tab') open(false);
        });
        document.addEventListener('click', e => { if (!menu.hidden && !e.target.closest('#lang')) open(false); });
        document.addEventListener('keydown', e => { if (e.key === 'Escape' && !menu.hidden) { open(false); btn.focus(); } });
    }

    // Footer language links work without a reload
    document.querySelectorAll('#footLangs [data-lang]').forEach(a => a.addEventListener('click', e => {
        e.preventDefault();
        hideToast();
        setLang(a.dataset.lang, true);
    }));

    /* ---- Start ---- */
    const start = window.__lang || 'en';
    if (start === 'en') {
        apply('en', {});
    } else {
        if (window.__i18n) {
            cache[start] = window.__i18n;
            cache[start].catch(() => delete cache[start]);
        }
        load(start)
            .then(d => {
                apply(start, d);
                if (html.getAttribute('data-lang-src') === 'browser') showToast(start);
            })
            .catch(() => apply('en', {}));
    }
})();
