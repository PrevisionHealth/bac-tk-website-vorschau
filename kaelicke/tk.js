/* kaelicke.com · Interaktionen, Animationen, Mess-Ereignisse
   Alles läuft ohne Bibliothek. Bei „reduzierte Bewegung“ bleiben nur Zustände, keine Bewegung. */
{
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  window.dataLayer = window.dataLayer || [];
  const track = (event, data) => window.dataLayer.push(Object.assign({ event }, data || {}));

  /* 1 · Einblenden beim Scrollen (Zeilen, Blöcke, Balken) */
  const io = new IntersectionObserver(es => es.forEach(e => {
    if (!e.isIntersecting) return;
    e.target.classList.add('in');
    io.unobserve(e.target);
  }), { threshold: .2 });
  document.querySelectorAll('.fx,.rv,.bar,.stat,.split,[data-lines]').forEach(el => io.observe(el));
  /* Stufen für Zeilen */
  document.querySelectorAll('[data-lines]').forEach(box => {
    box.querySelectorAll('.rv>span').forEach((s, i) => s.style.transitionDelay = (i * 0.12 + 0.1) + 's');
  });

  /* 1b · Achsenkreuz zeichnet sich, sobald ein Abschnitt erscheint */
  const secOn = new IntersectionObserver(es => es.forEach(e => {
    if (e.isIntersecting) { e.target.classList.add('on'); secOn.unobserve(e.target); }
  }), { threshold: .12 });
  document.querySelectorAll('.sec').forEach(el => secOn.observe(el));

  /* 2 · Zahl hochzählen */
  const countIO = new IntersectionObserver(es => es.forEach(e => {
    if (!e.isIntersecting) return;
    countIO.unobserve(e.target);
    const el = e.target, to = +el.dataset.count, t0 = performance.now(), dur = 1600;
    if (reduce) { el.textContent = to; return; }
    const step = t => {
      const p = Math.min(1, (t - t0) / dur), k = 1 - Math.pow(1 - p, 3);
      el.textContent = Math.round(to * k);
      if (p < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }), { threshold: .5 });
  document.querySelectorAll('[data-count]').forEach(el => countIO.observe(el));

  /* 3 · Hero: Foto sinkt langsamer und wird unschärfer (Tiefe), Kopfzeile wird zu Glas */
  const hero = document.querySelector('.hero'), ph = hero && hero.querySelector('.ph'), copy = hero && hero.querySelector('.copy');
  const top = document.querySelector('.top');
  let ticking = false;
  const onScroll = () => {
    ticking = false;
    const y = scrollY;
    if (top && !top.classList.contains('light')) top.classList.toggle('solid', y > (hero ? hero.offsetHeight - 80 : 40));
    if (!hero || reduce) return;
    const h = hero.offsetHeight, p = Math.min(1, y / h);
    ph.style.transform = `translate3d(0,${y * 0.28}px,0) scale(${1.04 + p * 0.06})`;
    ph.style.filter = `blur(${(p * 8).toFixed(2)}px)`;
    copy.style.transform = `translate3d(0,${y * -0.12}px,0)`;
    copy.style.opacity = String(1 - p * 1.4);
  };
  addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }, { passive: true });
  onScroll();

  /* 4 · Buch: dreht sich beim Scrollen zum Leser, folgt der Maus */
  const cover = document.querySelector('.cover'), stage = cover && cover.closest('.stage');
  if (cover && !reduce) {
    let hover = false;
    const scrollTilt = () => {
      if (hover) return;
      const r = stage.getBoundingClientRect(), c = (r.top + r.height / 2) / innerHeight; // 1 unten … 0 oben
      const ry = Math.max(-28, Math.min(-6, -6 - (c - .3) * 34));
      cover.style.setProperty('--ry', ry.toFixed(1) + 'deg');
    };
    addEventListener('scroll', () => requestAnimationFrame(scrollTilt), { passive: true });
    scrollTilt();
    if (matchMedia('(hover: hover)').matches) {
      stage.addEventListener('pointermove', e => {
        hover = true;
        const r = stage.getBoundingClientRect();
        const x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5;
        cover.style.setProperty('--ry', (x * 26 - 8).toFixed(1) + 'deg');
        cover.style.setProperty('--rx', (-y * 14).toFixed(1) + 'deg');
      });
      stage.addEventListener('pointerleave', () => { hover = false; cover.style.setProperty('--rx', '4deg'); scrollTilt(); });
    }
  }

  /* 5 · Formulare. Vorschau: kein Versand. Live: Brevo-Formular mit Double-Opt-in, Felder VORNAME, NACHNAME, EMAIL,
         BESTENLISTE (ja/nein), MARKE=TK, QUELLE, UTM_* → Sync nach HubSpot */
  const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
  document.querySelectorAll('form.form').forEach(f => {
    const msg = f.querySelector('.msg');
    f.addEventListener('submit', e => {
      e.preventDefault();
      let bad = null;
      f.querySelectorAll('input[required]').forEach(i => {
        const ok = i.type === 'email' ? EMAIL.test(i.value.trim()) : i.value.trim().length > 1;
        i.setAttribute('aria-invalid', ok ? 'false' : 'true');
        if (!ok && !bad) bad = i;
      });
      if (bad) {
        f.dataset.state = 'err';
        msg.textContent = bad.type === 'email' ? 'Bitte prüfen Sie Ihre E-Mail-Adresse.' : 'Bitte geben Sie Ihren ' + (bad.dataset.label || 'Namen') + ' an.';
        bad.focus();
        return;
      }
      const v = n => (f.querySelector('[name=' + n + ']') || {}).value || '';
      const lb = f.querySelector('[name=bestenliste]');
      f.dataset.state = 'ok';
      msg.textContent = f.dataset.ok.replace('{name}', v('vorname').trim());
      const p = new URLSearchParams(location.search);
      track(f.dataset.event, {
        marke: 'TK', liste: f.dataset.list, quelle: f.dataset.source || location.pathname,
        bestenliste: lb ? lb.checked : false,
        utm_source: p.get('utm_source') || '', utm_medium: p.get('utm_medium') || '', utm_campaign: p.get('utm_campaign') || ''
      });
    });
  });

  /* 5b · Ein Tag aus Ihrem Leben: aktiver Moment setzt Uhrzeit und Tageslicht */
  const day = document.querySelector('.day');
  if (day) {
    const timeEl = day.querySelector('.time'), whenEl = day.querySelector('.when'), dots = day.querySelectorAll('.dots i');
    const moms = [...day.querySelectorAll('.mom')];
    const toMin = t => { const [h, m] = t.split(':').map(Number); return h * 60 + m; };
    const fmt = m => String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0');
    let cur = toMin('12:30'), anim = 0;
    const setTime = t => {
      const to = toMin(t), from = cur; cur = to;
      if (reduce) { timeEl.textContent = t; return; }
      const t0 = performance.now(), id = ++anim;
      const step = n => {
        if (id !== anim) return;
        const p = Math.min(1, (n - t0) / 900), k = 1 - Math.pow(1 - p, 3);
        timeEl.textContent = p < 1 ? fmt(Math.round((from + (to - from) * k) / 5) * 5) : t;
        if (p < 1) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    };
    const activate = m => {
      moms.forEach(x => x.classList.toggle('act', x === m));
      const i = moms.indexOf(m);
      day.classList.remove('tone-0', 'tone-1', 'tone-2'); day.classList.add('tone-' + m.dataset.tone);
      dots.forEach((d, k) => d.classList.toggle('on', k === i));
      whenEl.textContent = m.dataset.label;
      setTime(m.dataset.time);
    };
    const momIO = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) activate(e.target); }), { rootMargin: '-45% 0px -45% 0px' });
    moms.forEach(m => momIO.observe(m));
    /* Zurück nach oben: wieder Mittag */
    const headIO = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting && e.boundingClientRect.top > 0) activate(moms[0]); }), { threshold: .6 });
    headIO.observe(day.querySelector('.dayhead'));
    day.querySelectorAll('.pick .btn').forEach(b => b.addEventListener('click', () => {
      day.querySelectorAll('.pick .btn').forEach(x => x.setAttribute('aria-pressed', String(x === b)));
      const r = day.querySelector('.res'); r.hidden = false;
      track('idee_gewaehlt', { idee: b.dataset.idee });
    }));
  }

  /* 6 · Messung je Abschnitt: gesehen + Verweildauer → zeigt, wo Besucher aussteigen */
  const seen = new Map();
  const secIO = new IntersectionObserver(es => es.forEach(e => {
    const id = e.target.dataset.section;
    if (e.isIntersecting) {
      if (!seen.has(id)) { seen.set(id, 0); track('abschnitt_gesehen', { abschnitt: id }); }
      e.target._t0 = performance.now();
    } else if (e.target._t0) {
      const ms = performance.now() - e.target._t0; e.target._t0 = 0;
      seen.set(id, seen.get(id) + ms);
    }
  }), { threshold: .4 });
  document.querySelectorAll('[data-section]').forEach(s => secIO.observe(s));
  addEventListener('pagehide', () => seen.forEach((ms, id) => ms > 0 && track('abschnitt_verweildauer', { abschnitt: id, sekunden: Math.round(ms / 1000) })));

  /* 7 · Klicks, die zählen */
  document.querySelectorAll('[data-click]').forEach(a => a.addEventListener('click', () => track(a.dataset.click)));
  document.querySelectorAll('.acc details').forEach(d => d.addEventListener('toggle', () => d.open && track('beispiel_aufgeklappt', { teil: d.dataset.part })));
}

/* PROBE · Haltung Wort für Wort, gesteuert über die Scroll-Position */
{
  const pin = document.querySelector('.pin');
  if (pin) {
    const words = [];
    pin.querySelectorAll('.words > span').forEach(sp => {
      const parts = sp.textContent.split(/\s+/).filter(Boolean);
      sp.textContent = '';
      parts.forEach((w, i) => { const e = document.createElement('span'); e.className = 'w'; e.textContent = w; sp.appendChild(e); if (i < parts.length - 1) sp.appendChild(document.createTextNode(' ')); words.push(e); });
    });
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const upd = () => {
      const r = pin.getBoundingClientRect(), span = pin.offsetHeight - innerHeight;
      const p = Math.min(1, Math.max(0, (innerHeight * .35 - r.top) / (span * .75 + innerHeight * .35)));
      const n = reduce ? words.length : Math.round(p * words.length);
      words.forEach((w, i) => w.classList.toggle('on', i < n));
    };
    addEventListener('scroll', () => requestAnimationFrame(upd), { passive: true });
    upd();
  }
}
