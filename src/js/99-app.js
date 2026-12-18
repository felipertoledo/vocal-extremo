'use strict';
/* Aplicação: rotas pelo hash, trilho de navegação, progresso, cronômetros dos exercícios e instalação offline. */
(function () {
  const { $, $$ } = VX;
  const AULAS = window.VX_AULAS || [];
  let refAlvo = null;

  /* ----- componentes interativos: montados quando a tela aparece ----- */
  function montarW(view) {
    $$('.w[data-w]', view).forEach(w => {
      if (w.dataset.ok) return;
      w.dataset.ok = '1';
      const f = VX.widgets[w.dataset.w];
      if (f) { try { f(w, w.dataset.arg); } catch (e) { console.error(e); w.textContent = 'Este componente não pôde ser carregado.'; } }
    });
  }

  /* ----- rotas ----- */
  function rota() {
    let id = decodeURIComponent((location.hash || '').slice(1)) || 'inicio';
    let v = document.getElementById(id);
    if (!v || !v.classList.contains('view')) { id = 'inicio'; v = document.getElementById(id); }
    $$('.view.ativa').forEach(x => x.classList.remove('ativa'));
    v.classList.add('ativa');
    $$('.trilho a').forEach(a => {
      if (a.getAttribute('href') === '#' + id && !a.classList.contains('marca')) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
    });
    const mod = v.dataset.mod;
    if (mod != null) { const d = $('.nav-mod[data-mod="' + mod + '"]'); if (d) d.open = true; }
    $('#trilho').classList.remove('aberto');
    $('#abre-trilho').setAttribute('aria-expanded', 'false');
    miniParar();
    VX.sint.parar();
    montarW(v);
    VX.emit('rota', id);
    if (id === 'referencias' && refAlvo) {
      const li = document.getElementById('ref-' + refAlvo);
      refAlvo = null;
      $$('.refs li.alvo').forEach(x => x.classList.remove('alvo'));
      if (li) { li.classList.add('alvo'); li.scrollIntoView({ block: 'center' }); return; }
    }
    window.scrollTo(0, 0);
    const atual = $('.trilho a[aria-current="page"]');
    if (atual && atual.scrollIntoView && window.innerWidth > 980) atual.scrollIntoView({ block: 'nearest' });
  }
  window.addEventListener('hashchange', rota);
  document.addEventListener('click', ev => {
    const c = ev.target.closest('a[data-ref]');
    if (c) refAlvo = c.dataset.ref;
  });
  $('#abre-trilho').addEventListener('click', () => {
    const aberto = $('#trilho').classList.toggle('aberto');
    $('#abre-trilho').setAttribute('aria-expanded', String(aberto));
  });
  document.addEventListener('keydown', ev => { if (ev.key === 'Escape' && $('#trilho').classList.contains('aberto')) { $('#trilho').classList.remove('aberto'); ev.preventDefault(); } });
  document.addEventListener('click', ev => {
    const t = $('#trilho');
    if (t.classList.contains('aberto') && !t.contains(ev.target) && ev.target.id !== 'abre-trilho') t.classList.remove('aberto');
  });

  /* ----- progresso ----- */
  function progresso() {
    const st = VX.store.get(), feitas = st.feitas, n = AULAS.filter(a => feitas[a.id]).length;
    $('#prog-barra').style.width = (AULAS.length ? n / AULAS.length * 100 : 0) + '%';
    $('#prog-txt').textContent = n + ' de ' + AULAS.length + ' aulas concluídas';
    $$('.nav-mod ol a').forEach(a => a.classList.toggle('feita', !!feitas[a.getAttribute('href').slice(1)]));
    $$('[data-feita]').forEach(c => { c.checked = !!feitas[c.dataset.feita]; });
    $$('.mod-card').forEach(card => {
      const doMod = AULAS.filter(a => a.mod === card.dataset.mod), ok = doMod.filter(a => feitas[a.id]).length;
      const s = card.querySelector('[data-feitas]');
      if (s) s.textContent = ok ? ok + '/' : '';
    });
    $('#kpi-aulas').textContent = n;
    const prox = AULAS.find(a => !feitas[a.id]);
    const cont = $('#continuar');
    if (prox && n > 0) { cont.href = '#' + prox.id; cont.textContent = 'Continuar: ' + prox.t; }
    else if (!prox && AULAS.length) { cont.href = '#treino'; cont.textContent = 'Ir para o treino guiado'; }
    $('#kpi-prox').textContent = prox ? 'Próxima: ' + prox.t + '.' : 'Todas as aulas concluídas.';
    const r = VX.diarioResumo ? VX.diarioResumo() : { min7: 0, seq: 0 };
    $('#kpi-min').textContent = r.min7;
    $('#kpi-dias').textContent = r.seq ? r.seq + (r.seq === 1 ? ' dia seguido de treino.' : ' dias seguidos de treino.') : (r.min7 ? 'Sequência interrompida. Retome hoje.' : 'Nenhum treino registrado ainda.');
    const sem = VX.semana();
    if (sem) {
      const f = VX.faseDaSemana(Math.min(sem, 12));
      $('#hj-fase').textContent = 'Fase ' + f;
      $('#hj-txt').textContent = sem <= 12 ? 'Semana ' + sem + ' de 12 do plano, contada a partir do seu primeiro treino. Repita a semana se a checagem pedir.' : 'Você passou das 12 semanas do plano. Siga em manutenção, três a quatro sessões por semana.';
    }
    if (VX.store.soMemoria()) $('#salvo-txt').textContent = 'Este navegador não permite salvar dados. O progresso vale só enquanto a página estiver aberta.';
  }
  document.addEventListener('change', ev => {
    const c = ev.target.closest('[data-feita]');
    if (c) VX.store.feita(c.dataset.feita, c.checked);
  });
  VX.on('estado', progresso);

  /* ----- cronômetro dos cartões de exercício ----- */
  let mt = null;
  function miniParar() {
    if (!mt) return;
    clearInterval(mt.iv);
    mt.b.classList.remove('rodando');
    mt.b.textContent = mt.rotulo;
    mt = null;
  }
  function miniIniciar(b) {
    const dur = +b.dataset.dur, reps = +b.dataset.reps, rest = +b.dataset.rest;
    VX.som.ctx();
    mt = { b, rotulo: b.textContent, rep: 1, etapa: 'prep', ate: performance.now() + 2500 };
    b.classList.add('rodando');
    const som = () => { mt.etapa = 'som'; mt.ate = performance.now() + dur * 1000; VX.som.comeca(); };
    mt.iv = setInterval(() => {
      if (mt.ate - performance.now() <= 0) {
        if (mt.etapa !== 'som') { if (mt.etapa === 'pausa') mt.rep++; som(); }
        else if (mt.rep >= reps) { VX.som.fim(); miniParar(); return; }
        else if (rest > 0) { mt.etapa = 'pausa'; mt.ate = performance.now() + rest * 1000; VX.som.termina(); }
        else { mt.rep++; mt.ate = performance.now() + dur * 1000; VX.som.tique(); }
      }
      const falta = Math.max(0, Math.ceil((mt.ate - performance.now()) / 1000));
      b.textContent = (mt.etapa === 'som' ? 'Som ' : mt.etapa === 'pausa' ? 'Pausa ' : 'Prepare ') + falta + ' s · ' + mt.rep + '/' + reps + ' · parar';
    }, 100);
  }
  $$('.mini-timer').forEach(b => {
    const reps = +b.dataset.reps, dur = +b.dataset.dur;
    b.textContent = 'Cronômetro · ' + (reps > 1 ? reps + ' × ' + dur + ' s' : dur + ' s');
  });
  document.addEventListener('click', ev => {
    const b = ev.target.closest('.mini-timer');
    if (!b) return;
    const mesmo = mt && mt.b === b;
    miniParar();
    if (!mesmo) miniIniciar(b);
  });

  /* ----- vídeos: o YouTube só é chamado quando a pessoa aperta para tocar ----- */
  document.addEventListener('click', ev => {
    const capa = ev.target.closest('.video-capa');
    if (!capa) return;
    const fig = capa.closest('.video'), id = fig.dataset.yt;
    if (!/^[\w-]{11}$/.test(id)) return;
    const quadro = VX.el('div', { class: 'video-quadro' }, VX.el('iframe', {
      src: 'https://www.youtube-nocookie.com/embed/' + id + '?autoplay=1&rel=0',
      title: fig.dataset.titulo || 'Vídeo',
      allow: 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share',
      allowfullscreen: true,
      referrerpolicy: 'strict-origin-when-cross-origin'
    }));
    fig._capa = capa;
    capa.replaceWith(quadro);
  });
  VX.on('rota', () => {
    $$('.video .video-quadro').forEach(q => { const fig = q.closest('.video'); if (fig._capa) q.replaceWith(fig._capa); else q.remove(); });
  });

  /* ----- instalação e uso offline (fora do Claude) ----- */
  if ('serviceWorker' in navigator && !window.claude && location.protocol === 'https:') {
    window.addEventListener('load', () => { navigator.serviceWorker.register('sw.js').catch(() => {}); });
  }

  progresso();
  rota();
})();
