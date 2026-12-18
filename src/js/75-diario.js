'use strict';
/* Diário de treino: resumo, gráfico, lista, anotação, exportar e importar. */
(function () {
  const { $, el } = VX;
  if (!$('#di-lista')) return;
  const ROT = { verde: 'verde', amarelo: 'amarelo', vermelho: 'vermelho' };

  function resumo() {
    const d = VX.store.get().diario;
    let min7 = 0, total = 0, seq = 0;
    for (let i = 0; i < 7; i++) min7 += (d[VX.diaMenos(i)] || {}).min || 0;
    for (const k in d) total += d[k].min || 0;
    for (let i = (d[VX.dia()] || {}).min ? 0 : 1; (d[VX.diaMenos(i)] || {}).min; i++) seq++;
    return { min7: Math.round(min7), total: Math.round(total), seq };
  }

  function desenhar() {
    const d = VX.store.get().diario, r = resumo();
    $('#di-min7').textContent = r.min7;
    $('#di-seq').textContent = r.seq;
    $('#di-seq-u').textContent = r.seq === 1 ? 'dia seguido' : 'dias seguidos';
    $('#di-total').textContent = r.total;
    const serie = [];
    for (let i = 13; i >= 0; i--) { const k = VX.diaMenos(i); serie.push({ r: k.slice(8), v: (d[k] || {}).min || 0 }); }
    VX.graf.barras($('#di-graf'), serie, 'min');
    const lista = $('#di-lista'), dias = Object.keys(d).sort().reverse().slice(0, 60);
    lista.textContent = '';
    if (!dias.length) {
      lista.append(el('p', { class: 'fraco', text: 'Nada registrado ainda. O diário se preenche quando você conclui um treino guiado, salva uma checagem ou uma medida.' }));
    }
    dias.forEach(k => {
      const e = d[k], pils = el('div');
      const pil = (t, cor) => pils.append(el('span', { class: 'pil', 'data-cor': cor || null, text: t }));
      if (e.min) pil(String(e.min).replace('.', ',') + ' min' + (e.ses ? ' · sessão ' + e.ses.join(', ') : ''));
      if (e.antes) pil('antes: ' + ROT[e.antes], e.antes);
      if (e.depois) pil('depois: ' + ROT[e.depois], e.depois);
      if (e.tmf) pil('fonação ' + VX.seg1(e.tmf) + ' s');
      if (e.sz) pil('s/z ' + String(e.sz).replace('.', ','));
      if (e.nota) pils.append(el('p', { style: 'margin:4px 0 0', text: e.nota }));
      lista.append(el('div', { class: 'dia' }, el('time', { datetime: k, text: VX.dataBr(k) }), pils));
    });
    const nota = $('#di-nota');
    if (document.activeElement !== nota) nota.value = (d[VX.dia()] || {}).nota || '';
  }

  $('#di-nota-salvar').addEventListener('click', () => {
    VX.store.hoje({ nota: $('#di-nota').value.trim().slice(0, 1200) });
    VX.aviso('Anotação salva.');
  });
  $('#di-exportar').addEventListener('click', () => {
    const txt = VX.store.exportar(), area = $('#di-texto');
    area.value = txt; area.hidden = false;
    try {
      const url = URL.createObjectURL(new Blob([txt], { type: 'application/json' }));
      const a = el('a', { href: url, download: 'vocal-extremo-diario-' + VX.dia() + '.json' });
      document.body.append(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 4000);
    } catch (e) {}
    VX.aviso('Diário exportado. Se o download não começar, copie o texto que apareceu abaixo dos botões.', 6000);
  });
  $('#di-importar').addEventListener('change', ev => {
    const arq = ev.target.files && ev.target.files[0];
    if (!arq) return;
    arq.text().then(t => { VX.store.importar(t); VX.aviso('Diário importado e somado ao que já existia.'); })
      .catch(() => VX.aviso('Não consegui ler esse arquivo. Use um arquivo gerado pelo botão Exportar.', 6000));
    ev.target.value = '';
  });
  let armado = 0;
  $('#di-apagar').addEventListener('click', ev => {
    const b = ev.currentTarget;
    if (Date.now() - armado < 4000) {
      VX.store.apagar(); armado = 0; b.textContent = 'Apagar tudo';
      VX.aviso('Progresso e diário apagados deste navegador.');
    } else {
      armado = Date.now(); b.textContent = 'Clique de novo para apagar';
      setTimeout(() => { if (armado) { armado = 0; b.textContent = 'Apagar tudo'; } }, 4000);
    }
  });
  VX.on('estado', desenhar);
  VX.on('rota', id => { if (id === 'diario') desenhar(); });
  VX.diarioResumo = resumo;
  desenhar();
})();
