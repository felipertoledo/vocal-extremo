'use strict';
/* Treino guiado: percorre o roteiro com cronômetro, bipes, metrônomo e leitura das instruções. */
(function () {
  const { $, el } = VX;
  if (!$('#tr-fases')) return;
  const R = VX.roteiros;
  let fase = 1, letra = 'A', sessao = null, passos = [], acum = [], total = 0, exec = null, forma = null;

  const usaVoz = () => VX.voz.ligada() && $('#tr-voz').checked;
  const prep = p => usaVoz() ? VX.clamp((p.t.length + p.d.length) / 13 / (VX.store.get().cfg.vel || 1) + 2, 4, 15) : VX.clamp(p.d.length / 26 + 2.5, 4, 9);
  const dose = p => (p.reps || 1) > 1 ? (p.reps + ' × ' + p.dur + ' s') : (p.dur >= 60 ? Math.round(p.dur / 60) + ' min' : p.dur + ' s');

  function escolher() {
    sessao = R.montar(fase, letra);
    passos = []; acum = []; total = 0;
    const ol = $('#tr-lista');
    ol.textContent = '';
    let dist = 0;
    sessao.blocos.forEach(b => {
      ol.append(el('li', { class: 'b', text: b.nome }));
      b.passos.forEach(p => {
        const li = el('li', null, el('span', { text: p.t }), el('span', { class: 'num', text: dose(p) }));
        ol.append(li);
        acum.push(total);
        total += prep(p) + R.tempo(p);
        if (p.dist) dist += p.dur * (p.reps || 1);
        passos.push(Object.assign({ bloco: b.nome, li }, p));
      });
    });
    const res = $('#tr-resumo');
    res.textContent = 'Fase ' + fase + ', ' + R.FASES[fase].toLowerCase() + '. Foco: ' + sessao.foco.toLowerCase() + '. ' + passos.length + ' passos, cerca de ' + Math.round(total / 60) +
      ' minutos, dos quais ' + (dist / 60).toFixed(1).replace('.', ',') + ' de som distorcido. ';
    res.append(el('a', { href: '#' + sessao.aula, text: 'Aula de referência' }));
  }
  function botoes() {
    VX.seg($('#tr-fases'), [1, 2, 3, 4].map(f => ({ v: f, t: f + ' · ' + R.FASES[f] })), fase, v => {
      fase = +v;
      if (!R.SESSOES[fase].includes(letra)) letra = 'A';
      botoes();
    });
    VX.seg($('#tr-sessoes'), R.SESSOES[fase].map(l => ({ v: l, t: 'Sessão ' + l })), letra, v => { letra = v; escolher(); });
    escolher();
  }

  /* ----- execução ----- */
  function pintar() {
    const p = passos[exec.i], reps = p.reps || 1;
    $('#tr-relogio').textContent = VX.mmss(exec.ate / 1000);
    $('#tr-relogio').classList.toggle('viva', exec.etapa === 'som');
    $('#tr-rep').textContent = exec.pausado ? 'Em pausa' :
      exec.etapa === 'prep' ? 'Prepare-se' :
      exec.etapa === 'som' ? (reps > 1 ? 'Som · repetição ' + exec.rep + ' de ' + reps : 'Agora') :
      'Pausa · a seguir, repetição ' + (exec.rep + 1) + ' de ' + reps;
    $('#tr-barra').style.width = (VX.clamp(exec.prog / (total * 1000), 0, 1) * 100).toFixed(1) + '%';
  }
  function entrar(i) {
    if (exec.cancela) { exec.cancela(); exec.cancela = null; }
    if (i >= passos.length) { fim(true); return; }
    const p = passos[i];
    exec.i = i; exec.etapa = 'prep'; exec.rep = 1; exec.ate = prep(p) * 1000; exec.prog = acum[i] * 1000;
    passos.forEach((q, k) => { q.li.className = k < i ? 'ok' : k === i ? 'atual' : ''; });
    $('#tr-bloco').textContent = p.bloco + ' · passo ' + (i + 1) + ' de ' + passos.length;
    $('#tr-titulo').textContent = p.t;
    $('#tr-desc').textContent = p.d;
    VX.som.bip(520, 0.07, 0.14);
    if (usaVoz()) VX.voz.falar(p.t + '. ' + p.d).catch(() => {}); else VX.voz.parar();
    pintar();
  }
  function som(p) {
    exec.etapa = 'som'; exec.ate = p.dur * 1000;
    VX.voz.parar();
    VX.som.comeca();
    if (p.bpm) exec.cancela = VX.metro.pulso(p.bpm, p.dur);
  }
  function avancar() {
    const p = passos[exec.i], reps = p.reps || 1;
    if (exec.etapa === 'prep') { exec.rep = 1; som(p); return; }
    if (exec.etapa === 'pausa') { exec.rep++; som(p); return; }
    if (exec.cancela) { exec.cancela(); exec.cancela = null; }
    if (exec.rep < reps) {
      if (p.rest > 0) { exec.etapa = 'pausa'; exec.ate = p.rest * 1000; VX.som.termina(); }
      else { exec.rep++; exec.ate = p.dur * 1000; VX.som.tique(); if (p.bpm) exec.cancela = VX.metro.pulso(p.bpm, p.dur); }
      return;
    }
    VX.som.termina();
    entrar(exec.i + 1);
  }
  function tique() {
    /* O teto no passo de tempo faz o relógio retomar de onde parou se a tela apagou ou a aba dormiu, em vez de saltar. */
    const agora = performance.now(), dt = Math.min(agora - exec.ultimo, 1500);
    exec.ultimo = agora;
    if (exec.pausado) return;
    exec.ate -= dt; exec.ativo += dt; exec.prog += dt;
    if (exec.ate <= 0) avancar();
    if (exec) pintar();
  }
  function manterTela() {
    try { if (navigator.wakeLock) navigator.wakeLock.request('screen').then(t => { if (exec) exec.trava = t; else t.release(); }).catch(() => {}); } catch (e) {}
  }
  /* O navegador solta a trava de tela quando a página fica oculta. Ao voltar, pede de novo. */
  document.addEventListener('visibilitychange', () => { if (exec && document.visibilityState === 'visible') manterTela(); });
  function iniciar() {
    VX.som.ctx();
    escolher();
    exec = { i: 0, etapa: 'prep', rep: 1, ate: 0, ativo: 0, prog: 0, pausado: false, ultimo: performance.now(), cancela: null, trava: null };
    $('#tr-escolha').hidden = true; $('#tr-final').hidden = true; $('#tr-palco').hidden = false;
    $('#tr-pausa').textContent = 'Pausar';
    manterTela();
    entrar(0);
    exec.iv = setInterval(tique, 100);
    $('#tr-palco').scrollIntoView({ block: 'start', behavior: VX.reduzMovimento() ? 'auto' : 'smooth' });
  }
  function pausar(forca) {
    if (!exec) return;
    exec.pausado = forca == null ? !exec.pausado : forca;
    $('#tr-pausa').textContent = exec.pausado ? 'Continuar' : 'Pausar';
    if (exec.pausado) { VX.voz.parar(); if (exec.cancela) { exec.cancela(); exec.cancela = null; } }
    exec.ultimo = performance.now();
    pintar();
  }
  function fim(completo) {
    if (!exec) return;
    clearInterval(exec.iv);
    if (exec.cancela) exec.cancela();
    if (exec.trava) { try { exec.trava.release(); } catch (e) {} }
    VX.voz.parar();
    const minutos = Math.round(exec.ativo / 60000 * 2) / 2;
    exec = null;
    passos.forEach(q => { q.li.className = completo ? 'ok' : q.li.className; });
    $('#tr-palco').hidden = true;
    if (minutos < 1) { $('#tr-escolha').hidden = false; VX.aviso('Sessão encerrada antes de um minuto. Nada foi registrado.'); return; }
    if (completo) VX.som.fim();
    const fin = $('#tr-final'), res = $('#tr-final-res');
    fin.hidden = false; fin.dataset.min = minutos; res.hidden = true;
    forma = VX.checagem.montar($('#tr-final-form'), 'depois', 'trf', cor => { res.hidden = !cor; VX.checagem.mostrar(res, 'depois', cor); });
    fin.querySelector('h3').textContent = (completo ? 'Sessão concluída: ' : 'Sessão encerrada: ') + String(minutos).replace('.', ',') + ' min. Como ficou a voz?';
    fin.scrollIntoView({ block: 'start', behavior: 'auto' });
  }
  function salvar() {
    const fin = $('#tr-final'), cor = forma && forma.cor();
    VX.store.somaTreino(sessao.id, +fin.dataset.min || 0);
    if (cor) VX.store.hoje({ depois: cor });
    const ordem = R.SESSOES[fase], prox = ordem[(ordem.indexOf(letra) + 1) % ordem.length];
    VX.store.cfg({ fase, sessao: prox });
    letra = prox;
    fin.hidden = true; $('#tr-escolha').hidden = false;
    botoes();
    VX.aviso('Treino salvo no diário.' + (cor ? '' : ' A checagem ficou em branco.'));
  }

  /* ----- voz ----- */
  function vozUi() {
    const ok = VX.voz.disponivel();
    $('#tr-voz-l').hidden = !ok;
    $('#tr-voz').checked = VX.store.get().cfg.voz !== false;
    const vs = VX.voz.vozes(), sel = $('#voz-sel');
    $('#voz-campo').hidden = !(ok && vs.length > 1);
    if (vs.length > 1) {
      const escolhida = VX.voz.escolhida();
      sel.textContent = '';
      vs.forEach(v => sel.append(el('option', { value: v.name, text: v.name.replace(/Microsoft |Google /, ''), selected: v.name === escolhida })));
    }
    if (!exec) escolher();
  }
  $('#tr-voz').addEventListener('change', e => { VX.store.cfg({ voz: e.target.checked }); if (!exec) escolher(); });
  $('#voz-sel').addEventListener('change', e => { VX.store.cfg({ vozNome: e.target.value }); VX.voz.falar('Esta é a voz escolhida.').catch(() => {}); });
  VX.on('voz', vozUi);

  $('#tr-iniciar').addEventListener('click', iniciar);
  $('#tr-pausa').addEventListener('click', () => pausar());
  $('#tr-pula').addEventListener('click', () => { if (exec) { VX.voz.parar(); entrar(exec.i + 1); } });
  $('#tr-fim').addEventListener('click', () => fim(false));
  $('#tr-salvar').addEventListener('click', salvar);
  VX.on('rota', id => { if (id !== 'treino' && exec && !exec.pausado) pausar(true); });

  const cfg = VX.store.get().cfg, sem = VX.semana();
  fase = sem ? Math.min(4, VX.faseDaSemana(sem)) : VX.clamp(+cfg.fase || 1, 1, 4);
  letra = R.SESSOES[fase].includes(cfg.sessao) ? cfg.sessao : 'A';
  botoes();
  vozUi();
})();
