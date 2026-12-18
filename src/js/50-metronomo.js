'use strict';
/* Metrônomo de sílabas: agenda os cliques no relógio de áudio para não oscilar. */
VX.metro = (function () {
  const { $, $$ } = VX;
  const SUBS = [{ v: 1, t: 'Semínimas' }, { v: 2, t: 'Colcheias' }, { v: 4, t: 'Semicolcheias' }];
  const PADS = {
    ta: { t: 'Tá-ca', 1: 'TÁ · TÁ · TÁ · TÁ', 2: 'TÁ-ca · TÁ-ca · TÁ-ca · TÁ-ca', 4: 'TÁ-ca-di-mi · TÁ-ca-di-mi' },
    ra: { t: 'Rá', 1: 'RÁ · RÁ · RÁ · RÁ', 2: 'RÁ-rá · RÁ-rá · RÁ-rá · RÁ-rá', 4: 'RÁ-rá-rá-rá · RÁ-rá-rá-rá' },
    pal: { t: 'Palavras', 1: 'QUEBRA · CORTA · BATE · PARTE', 2: 'QUE-bra · COR-ta · BA-te · PAR-te', 4: 'QUEBRA-corta · BATE-parte' },
    resp: { t: 'Som e pausa', 1: 'RÁ · RÁ · RÁ · gole de ar', 2: 'RÁ-rá · RÁ-rá · RÁ-rá · gole de ar', 4: 'RÁ-rá-rá-rá · RÁ-rá-rá-rá · gole' }
  };
  let bpm = 100, sub = 1, pad = 'ta', ligado = false, timer = 0, prox = 0, passo = 0, visuais = [];

  function clique(t, forte, fraco) {
    const c = VX.som.ctx(), o = c.createOscillator(), g = c.createGain();
    o.frequency.value = forte ? 1568 : fraco ? 740 : 1046;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(forte ? 0.3 : fraco ? 0.1 : 0.2, t + 0.004);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.05);
    o.connect(g); g.connect(VX.som.saida());
    o.start(t); o.stop(t + 0.07);
  }
  function luz(tempo) {
    const is = $$('#me-beat i');
    is.forEach((i, k) => { i.className = k === tempo ? 'on' + (k === 0 ? ' forte' : '') : ''; });
  }
  function agendar() {
    const c = VX.som.ctx();
    if (!c) return;
    const intervalo = 60 / bpm / sub;
    while (prox < c.currentTime + 0.14) {
      const tempo = Math.floor(passo / sub) % 4, cabeca = passo % sub === 0;
      clique(prox, cabeca && tempo === 0, !cabeca);
      if (cabeca) visuais.push(setTimeout(luz, Math.max(0, (prox - c.currentTime) * 1000), tempo));
      prox += intervalo;
      passo++;
    }
  }
  function parar() {
    ligado = false;
    clearInterval(timer);
    visuais.forEach(clearTimeout); visuais = [];
    luz(-1);
    const b = $('#me-iniciar');
    if (b) b.textContent = 'Ligar metrônomo';
  }
  function ligar() {
    const c = VX.som.ctx();
    if (!c) { VX.aviso('Este navegador não oferece áudio sintetizado.'); return; }
    ligado = true; passo = 0; prox = c.currentTime + 0.08;
    timer = setInterval(agendar, 25);
    agendar();
    $('#me-iniciar').textContent = 'Desligar';
  }
  function texto() {
    $('#me-sil').textContent = PADS[pad][sub];
    $('#me-bpm-n').textContent = bpm;
    $('#me-dica').textContent = 'Fale no tempo primeiro. Depois em voz de chamada. A distorção entra por último, em blocos de 15 segundos com pausa igual.';
  }
  if ($('#me-bpm')) {
    VX.seg($('#me-sub'), SUBS, sub, v => { sub = +v; texto(); if (ligado) { parar(); ligar(); } });
    VX.seg($('#me-pad'), Object.keys(PADS).map(k => ({ v: k, t: PADS[k].t })), pad, v => { pad = v; texto(); });
    $('#me-bpm').addEventListener('input', e => { bpm = +e.target.value; texto(); });
    $('#me-iniciar').addEventListener('click', () => { if (ligado) parar(); else ligar(); });
    VX.on('rota', id => { if (id !== 'metronomo' && ligado) parar(); });
    texto();
  }
  /* Cliques avulsos para o treino guiado: devolve uma função que cancela. */
  function pulso(bpmFixo, segundos) {
    const c = VX.som.ctx();
    if (!c) return () => {};
    const ids = [], n = Math.floor(segundos * bpmFixo / 60);
    for (let k = 0; k < n; k++) {
      ids.push(setTimeout(() => clique(c.currentTime + 0.01, k % 4 === 0, false), k * 60000 / bpmFixo));
    }
    return () => ids.forEach(clearTimeout);
  }
  return { pulso };
})();
