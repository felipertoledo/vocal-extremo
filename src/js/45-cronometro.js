'use strict';
/* Cronômetro de fonação: tempo máximo em /a/ e relação s/z. */
(function () {
  const { $, el } = VX;
  const caixa = $('#cr-cartoes');
  if (!caixa) return;
  const SONS = [
    { k: 'a', nome: 'Tempo máximo de fonação', som: 'aaa', instr: 'Sustente "aaa" em tom e volume confortáveis, até o fim do ar, sem apertar no final.' },
    { k: 's', nome: 'Sibilo', som: 'sss', instr: 'Sustente "sss" o máximo que conseguir, com chiado constante.' },
    { k: 'z', nome: 'Zumbido', som: 'zzz', instr: 'Sustente "zzz" o máximo que conseguir, com voz.' }
  ];
  const tent = { a: [], s: [], z: [] };
  let ativo = null, raf = 0;

  const melhor = k => tent[k].length ? Math.max(...tent[k]) : 0;
  const ui = {};

  function atualizar() {
    SONS.forEach(sn => {
      const u = ui[sn.k], m = melhor(sn.k);
      u.lista.textContent = tent[sn.k].length
        ? tent[sn.k].map((v, i) => (i + 1) + 'ª ' + VX.seg1(v) + ' s').join('  ·  ') + (tent[sn.k].length > 1 ? '  ·  melhor ' + VX.seg1(m) + ' s' : '')
        : 'Três tentativas, com um minuto de intervalo.';
    });
    const a = melhor('a'), s = melhor('s'), z = melhor('z');
    const partes = [];
    if (a) partes.push('Tempo máximo de fonação: ' + VX.seg1(a) + ' s.');
    if (s && z) {
      const r = s / z;
      partes.push('Relação s/z: ' + r.toFixed(2).replace('.', ',') + '. ' +
        (r <= 1.2 ? 'Perto de 1, como esperado.' : r <= 1.4 ? 'Um pouco acima de 1. Repita em outro dia antes de concluir algo.' : 'Acima de 1,4. Se repetir por duas semanas, veja a aula de sinais de alarme.'));
    } else if (s || z) partes.push('Meça também o ' + (s ? '"zzz"' : '"sss"') + ' para calcular a relação s/z.');
    $('#cr-res').textContent = partes.join(' ') || 'Faça três tentativas de cada som. Vale a melhor.';
    $('#cr-salvar').disabled = !(a || (s && z));
  }

  function parar(registra) {
    if (!ativo) return;
    cancelAnimationFrame(raf);
    const dur = (performance.now() - ativo.ini) / 1000, k = ativo.k, u = ui[k];
    ativo = null;
    u.botao.textContent = 'Começar';
    u.relogio.classList.remove('viva');
    if (registra && dur >= 1) {
      tent[k].push(Math.round(dur * 10) / 10);
      if (tent[k].length > 3) tent[k].shift();
      VX.som.termina();
    }
    atualizar();
  }
  function quadro() {
    if (!ativo) return;
    ui[ativo.k].relogio.textContent = VX.seg1((performance.now() - ativo.ini) / 1000);
    raf = requestAnimationFrame(quadro);
  }
  function alternar(k) {
    if (ativo && ativo.k === k) { parar(true); return; }
    if (ativo) parar(false);
    VX.som.bip(880, 0.1);
    ativo = { k, ini: performance.now() };
    ui[k].botao.textContent = 'Parar';
    ui[k].relogio.classList.add('viva');
    raf = requestAnimationFrame(quadro);
  }

  SONS.forEach(sn => {
    const relogio = el('div', { class: 'relogio', text: '0,0' });
    const botao = el('button', { class: 'btn btn-forte', type: 'button', text: 'Começar', onclick: () => alternar(sn.k) });
    const lista = el('p', { class: 'fraco', style: 'margin:10px 0 0;min-height:2.9em;font-variant-numeric:tabular-nums' });
    ui[sn.k] = { relogio, botao, lista };
    caixa.append(el('div', { class: 'painel cartao' },
      el('p', { class: 'rot', style: 'margin-bottom:6px', text: sn.som }), el('h3', { text: sn.nome }), el('p', { style: 'flex:1', text: sn.instr }),
      relogio, el('div', { class: 'linha', style: 'margin-top:10px' }, botao), lista));
  });

  function historico() {
    const d = VX.store.get().diario;
    const dias = Object.keys(d).filter(k => d[k].tmf).sort().slice(-12);
    VX.graf.linha($('#cr-graf'), dias.map(k => ({ r: VX.dataBr(k).slice(0, 5), v: d[k].tmf })), 's');
    $('#cr-graf').style.display = dias.length ? '' : 'none';
    const sz = Object.keys(d).filter(k => d[k].sz).sort().slice(-6);
    $('#cr-hist').textContent = dias.length
      ? 'Tempo máximo de fonação, em segundos.' + (sz.length ? ' Relação s/z recente: ' + sz.map(k => VX.dataBr(k).slice(0, 5) + ' ' + String(d[k].sz).replace('.', ',')).join(' · ') + '.' : '')
      : 'Sem medidas salvas ainda.';
  }

  $('#cr-salvar').addEventListener('click', () => {
    const a = melhor('a'), s = melhor('s'), z = melhor('z'), m = {};
    if (a) m.tmf = a;
    if (s && z) { m.s = s; m.z = z; m.sz = Math.round(s / z * 100) / 100; }
    VX.store.hoje(m);
    VX.aviso('Medidas salvas no diário de hoje.');
    historico();
  });
  $('#cr-zerar').addEventListener('click', () => {
    parar(false);
    tent.a = []; tent.s = []; tent.z = [];
    SONS.forEach(sn => { ui[sn.k].relogio.textContent = '0,0'; });
    atualizar();
  });
  VX.on('rota', id => { if (id !== 'cronometro') parar(false); else historico(); });
  VX.on('estado', historico);
  atualizar();
  historico();
})();
