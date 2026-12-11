/* Efeitos da página de vendas. Sem bibliotecas. Fora do modo de edição (?editar). */
(function () {
  const editar = /[?&]editar/.test(location.search);
  const rm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => [...(r || document).querySelectorAll(s)];

  /* ---------- contagem regressiva (roda sempre) ---------- */
  const cont = $('#contagem');
  if (cont) {
    const alvo = new Date(cont.dataset.alvo).getTime();
    const el = k => $('[data-u=' + k + ']', cont);
    const p2 = n => String(n).padStart(2, '0');
    const tick = () => {
      const t = alvo - Date.now();
      if (t <= 0) { cont.classList.add('fx-fim'); const l = $('.fx-count-label', cont); if (l) l.textContent = 'O Intensivo já começou'; return false; }
      el('d').textContent = p2(Math.floor(t / 864e5));
      el('h').textContent = p2(Math.floor(t % 864e5 / 36e5));
      el('m').textContent = p2(Math.floor(t % 36e5 / 6e4));
      el('s').textContent = p2(Math.floor(t % 6e4 / 1e3));
      return true;
    };
    if (tick()) { const iv = setInterval(() => { if (!tick()) clearInterval(iv); }, 1000); }
  }

  if (editar) return;
  document.documentElement.classList.add('fx');

  /* ---------- barra de progresso, cabeçalho e botão fixo do celular ---------- */
  const rail = document.createElement('div'); rail.className = 'fx-rail'; rail.setAttribute('aria-hidden', 'true');
  rail.innerHTML = '<div class="fx-rail-fill"></div>';
  rail.removeAttribute('aria-hidden'); rail.setAttribute('role', 'scrollbar'); rail.setAttribute('aria-label', 'Rolar a página');
  document.body.appendChild(rail);
  const railFill = rail.firstChild;
  /* clicar ou arrastar a barra rola a página */
  const irPara = ev => {
    const r = rail.getBoundingClientRect();
    const f = Math.max(0, Math.min(1, (ev.clientY - r.top) / r.height));
    window.scrollTo(0, f * (document.documentElement.scrollHeight - innerHeight));
  };
  rail.addEventListener('pointerdown', ev => {
    ev.preventDefault(); rail.setPointerCapture(ev.pointerId); rail.classList.add('drag'); irPara(ev);
  });
  rail.addEventListener('pointermove', ev => { if (rail.classList.contains('drag')) irPara(ev); });
  const solta = () => rail.classList.remove('drag');
  rail.addEventListener('pointerup', solta); rail.addEventListener('pointercancel', solta);
  const header = $('header'), mob = $('.mobile-cta'), preco = $('#inscricao aside');
  let precoVisivel = false;
  if (preco && 'IntersectionObserver' in window) {
    new IntersectionObserver(es => { precoVisivel = es[0].isIntersecting; onScroll(); }).observe(preco);
  }
  let raf = 0;
  function onScroll() {
    if (raf) return;
    raf = requestAnimationFrame(() => {
      raf = 0;
      const y = window.scrollY, max = document.documentElement.scrollHeight - innerHeight;
      const p = max > 0 ? Math.min(100, y / max * 100) : 0;
      railFill.style.height = p + '%';
      if (header) header.classList.toggle('fx-small', y > 40);
      if (mob) mob.classList.toggle('show', y > 520 && !precoVisivel);
    });
  }
  addEventListener('scroll', onScroll, { passive: true }); onScroll();

  const topo = $('#topo');

  /* ---------- entrada ao rolar ---------- */
  if (!rm && 'IntersectionObserver' in window) {
    /* o efeito repete: aparece ao entrar na tela (descendo ou subindo) e volta a esconder quando sai por completo */
    const timers = new WeakMap();
    const io = new IntersectionObserver(es => {
      es.forEach(en => {
        if (!en.isIntersecting) return;
        const k = en.target;
        if (k.style.getPropertyValue('--d') === '' && k.dataset.d) k.style.setProperty('--d', k.dataset.d);
        k.classList.add('in');
        clearTimeout(timers.get(k));
        timers.set(k, setTimeout(() => { k.classList.remove('rv', 'in'); k.style.removeProperty('--d'); }, 1400));
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -6% 0px' });
    const ioOut = new IntersectionObserver(es => {
      es.forEach(en => {
        if (en.isIntersecting) return;
        const k = en.target;
        clearTimeout(timers.get(k));
        k.classList.remove('in');
        k.style.setProperty('--d', k.dataset.d || '0s');
        k.classList.add('rv');
      });
    }, { threshold: 0 });
    const mark = (k, i) => { const d = Math.min(i, 7) * 0.09 + 's'; k.dataset.d = d; k.classList.add('rv'); k.style.setProperty('--d', d); io.observe(k); ioOut.observe(k); };
    const isWrap = e => { const s = getComputedStyle(e); return s.display === 'flex' && s.flexWrap === 'wrap'; };
    const temWrap = e => isWrap(e) || $$('div,aside,section', e).some(isWrap);
    const visit = c => {
      let i = 0;
      [...c.children].forEach(k => {
        if (!['DIV', 'ASIDE', 'SECTION', 'ARTICLE', 'P', 'H1', 'H2', 'H3', 'DETAILS', 'UL', 'FIGURE'].includes(k.tagName)) return;
        if (!temWrap(k)) mark(k, i++); else visit(k);
      });
    };
    /* topo: só os blocos principais */
    if (topo) {
      const inner = topo.firstElementChild;
      if (inner) { const col = inner.firstElementChild; if (col) [...col.children].forEach((k, i) => mark(k, i)); const side = $('aside', inner); if (side) mark(side, 3); }
    }
    $$('section:not(#topo)').forEach(visit);
  }

  /* ---------- números que contam ---------- */
  const nums = $$('section[aria-label="O Intensivo em números"] p:first-child');
  if (!rm && 'IntersectionObserver' in window) {
    nums.forEach(p => {
      const m = p.textContent.match(/^(\d+)([\s\S]*)$/); if (!m) return;
      const alvo = +m[1], span = document.createElement('span'); span.textContent = '0';
      p.textContent = ''; p.appendChild(span); p.appendChild(document.createTextNode(m[2]));
      /* conta de 0 até o valor toda vez que a faixa entra na tela; zera quando sai por completo */
      let raf2 = 0;
      const dur = 1500 + alvo * 12;
      const conta = () => {
        cancelAnimationFrame(raf2);
        const t0 = performance.now();
        const step = t => {
          const k = Math.min(1, (t - t0) / dur);
          span.textContent = Math.round(alvo * (1 - Math.pow(1 - k, 2.2)));
          if (k < 1) raf2 = requestAnimationFrame(step);
        };
        raf2 = requestAnimationFrame(step);
      };
      const io2 = new IntersectionObserver(es => {
        if (es[0].isIntersecting) { if (!p.dataset.contando) { p.dataset.contando = '1'; conta(); } }
        else { cancelAnimationFrame(raf2); delete p.dataset.contando; span.textContent = '0'; }
      }, { threshold: 0.5 });
      io2.observe(p);
    });
  }

  /* ---------- clique em "Garantir minha vaga" ---------- */
  function confete(x, y) {
    const cores = ['#F26E00', '#22D3E6', '#F7A145', '#FFFFFF', '#0E9AA7'];
    for (let i = 0; i < 22; i++) {
      const p = document.createElement('i'); p.className = 'fx-conf';
      p.style.left = x + 'px'; p.style.top = y + 'px'; p.style.background = cores[i % cores.length];
      document.body.appendChild(p);
      const ang = Math.random() * Math.PI * 2, dist = 70 + Math.random() * 110;
      const dx = Math.cos(ang) * dist, dy = Math.sin(ang) * dist - 40;
      p.animate([
        { transform: 'translate(0,0) rotate(0deg)', opacity: 1 },
        { transform: 'translate(' + dx + 'px,' + (dy + 90) + 'px) rotate(' + (Math.random() * 540 - 270) + 'deg)', opacity: 0 }
      ], { duration: 800 + Math.random() * 400, easing: 'cubic-bezier(.2,.7,.3,1)' }).onfinish = () => p.remove();
    }
  }
  document.addEventListener('click', e => {
    const a = e.target.closest('[data-checkout],[data-vaga]'); if (!a) return;
    /* botões "Garantir minha vaga" de fora do card descem até o card de preço; só o botão do card abre o pagamento */
    if (a.hasAttribute('data-vaga') && preco) { e.preventDefault(); preco.parentElement.scrollIntoView({ behavior: 'smooth', block: 'center' }); }
    const r = a.getBoundingClientRect();
    const x = e.clientX || r.left + r.width / 2, y = e.clientY || r.top + r.height / 2;
    if (!rm) {
      confete(x, y);
      const rip = document.createElement('span'); rip.className = 'fx-rip';
      rip.style.left = (x - r.left) + 'px'; rip.style.top = (y - r.top) + 'px'; a.appendChild(rip);
      setTimeout(() => rip.remove(), 700);
    }
    const abreCheckout = a.target === '_blank';
    if (abreCheckout) {
      if (!a.dataset.t) { a.dataset.t = a.textContent; a.textContent = 'Abrindo o pagamento...'; setTimeout(() => { a.textContent = a.dataset.t; delete a.dataset.t; }, 1600); }
    } else if (preco) {
      const alvoCard = preco.parentElement;
      setTimeout(() => { alvoCard.classList.remove('fx-flash'); void alvoCard.offsetWidth; alvoCard.classList.add('fx-flash'); setTimeout(() => alvoCard.classList.remove('fx-flash'), 2000); }, preco.getBoundingClientRect().top > innerHeight || preco.getBoundingClientRect().bottom < 0 ? 650 : 0);
    }
  });
})();
