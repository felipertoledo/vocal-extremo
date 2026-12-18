'use strict';
/* Respiração guiada: padrões cronometrados com desenho que expande e esvazia. */
(function () {
  const { $, svg } = VX;
  const PADROES = [
    { id: 'baixa', nome: 'Baixa e silenciosa', ciclos: 6,
      desc: 'Inspire pelo nariz em 4 segundos abrindo as costelas para os lados, segure aberto por 2 e solte em "sss" por 8. Seis ciclos.',
      fases: [['Inspire pelo nariz', 4, 'in'], ['Segure aberto', 2, 'hold'], ['Solte em sss', 8, 'out']] },
    { id: 'sibilo', nome: 'Sibilo longo', ciclos: 4,
      desc: 'O sibilo cresce a cada ciclo: 12, 16, 20 e 24 segundos. O chiado não pode mudar do começo ao fim.',
      fases: [['Inspire baixo', 3, 'in'], ['Sss constante', [12, 16, 20, 24], 'out'], ['Descanse', 4, 'rest']] },
    { id: 'pulsos', nome: 'Pulsos', ciclos: 4,
      desc: 'Oito "ts" curtos, um por segundo, num só fôlego. Quem corta cada pulso é a barriga, não a garganta.',
      fases: [['Inspire baixo', 3, 'in'], ['Ts, ts, ts: um por segundo', 8, 'pulse'], ['Descanse', 4, 'rest']] },
    { id: 'gole', nome: 'Gole de ar', ciclos: 8,
      desc: 'Seis segundos de sibilo e reposição do ar em um segundo, pela boca, sem barulho e sem levantar os ombros.',
      fases: [['Gole de ar', 1, 'in'], ['Sss', 6, 'out']] }
  ];

  let padrao = PADROES[0], plano = [], rodando = false, raf = 0, ini = 0, iAnt = -1, tiqueAnt = -1;
  const sv = $('#re-svg');
  if (!sv) return;
  const tronco = svg('path', { d: 'M92 20Q150 4 208 20Q236 70 232 140Q230 210 214 258L86 258Q70 210 68 140Q64 70 92 20Z', fill: 'none', stroke: '#3b322e', 'stroke-width': 2 });
  const costelas = svg('ellipse', { cx: 150, cy: 108, rx: 60, ry: 68, fill: 'rgba(210,76,52,0.22)', stroke: '#d24c34', 'stroke-width': 2.5 });
  const barriga = svg('ellipse', { cx: 150, cy: 204, rx: 44, ry: 32, fill: 'rgba(201,162,74,0.16)', stroke: '#c9a24a', 'stroke-width': 2 });
  const arcos = [78, 104, 130].map(y => svg('path', { fill: 'none', stroke: '#d24c34', 'stroke-opacity': 0.5, 'stroke-width': 1.5 }));
  const tC = svg('text', { x: 150, y: 112, 'text-anchor': 'middle', 'font-size': 12, fill: '#ebe3d5', 'font-family': 'Barlow, sans-serif', 'letter-spacing': 1.5 }, 'COSTELAS');
  const tB = svg('text', { x: 150, y: 208, 'text-anchor': 'middle', 'font-size': 12, fill: '#ebe3d5', 'font-family': 'Barlow, sans-serif', 'letter-spacing': 1.5 }, 'ABDOME');
  sv.append(tronco, costelas, barriga, ...arcos, tC, tB);

  function desenhar(cheio) {
    const rx = 56 + 18 * cheio;
    costelas.setAttribute('rx', rx.toFixed(1));
    barriga.setAttribute('rx', (40 + 12 * cheio).toFixed(1));
    barriga.setAttribute('ry', (30 + 5 * cheio).toFixed(1));
    [78, 104, 130].forEach((y, i) => arcos[i].setAttribute('d', `M${(150 - rx * 0.82).toFixed(1)} ${y}Q150 ${y + 12} ${(150 + rx * 0.82).toFixed(1)} ${y}`));
  }
  function montar() {
    plano = [];
    let t = 3;
    for (let c = 0; c < padrao.ciclos; c++) {
      padrao.fases.forEach(f => {
        const dur = Array.isArray(f[1]) ? f[1][Math.min(c, f[1].length - 1)] : f[1];
        plano.push({ nome: f[0], dur, tipo: f[2], ciclo: c + 1, ini: t });
        t += dur;
      });
    }
    plano.fim = t;
  }
  function parar(completo) {
    rodando = false;
    cancelAnimationFrame(raf);
    $('#re-iniciar').textContent = 'Começar';
    $('#re-fase').textContent = completo ? 'Concluído' : 'Aperte começar';
    $('#re-ciclo').textContent = completo ? padrao.ciclos + ' ciclos feitos' : 'Pronto';
    $('#re-cont').textContent = '0';
    $('#re-cont').classList.remove('viva');
    desenhar(0.15);
  }
  function quadro(agora) {
    if (!rodando) return;
    const e = (agora - ini) / 1000;
    if (e >= plano.fim) { VX.som.fim(); parar(true); return; }
    if (e < 3) {
      $('#re-fase').textContent = 'Prepare-se';
      $('#re-ciclo').textContent = padrao.nome;
      $('#re-cont').textContent = String(Math.ceil(3 - e));
      desenhar(0.15);
    } else {
      let i = plano.length - 1;
      while (i > 0 && plano[i].ini > e) i--;
      const f = plano[i], p = VX.clamp((e - f.ini) / f.dur, 0, 1);
      if (i !== iAnt) {
        iAnt = i; tiqueAnt = -1;
        $('#re-fase').textContent = f.nome;
        $('#re-ciclo').textContent = 'Ciclo ' + f.ciclo + ' de ' + padrao.ciclos;
        $('#re-cont').classList.toggle('viva', f.tipo === 'out' || f.tipo === 'pulse');
        if (f.tipo === 'in') VX.som.bip(520, 0.12);
        else if (f.tipo === 'out') VX.som.bip(880, 0.12);
        else if (f.tipo === 'rest' || f.tipo === 'hold') VX.som.bip(660, 0.06, 0.12);
      }
      if (f.tipo === 'pulse') {
        const k = Math.floor(e - f.ini);
        if (k !== tiqueAnt) { tiqueAnt = k; VX.som.tique(); }
      }
      $('#re-cont').textContent = String(Math.ceil(f.dur * (1 - p)));
      const cheio = f.tipo === 'in' ? 0.15 + 0.85 * p : f.tipo === 'hold' ? 1 : f.tipo === 'rest' ? 0.15 :
        f.tipo === 'pulse' ? 1 - 0.85 * (Math.floor(p * 8) / 8) : 1 - 0.85 * p;
      desenhar(cheio);
    }
    raf = requestAnimationFrame(quadro);
  }
  function iniciar() {
    VX.som.ctx();
    montar();
    rodando = true; iAnt = -1; ini = performance.now();
    $('#re-iniciar').textContent = 'Parar';
    raf = requestAnimationFrame(quadro);
  }
  VX.seg($('#re-padroes'), PADROES.map(p => ({ v: p.id, t: p.nome })), padrao.id, id => {
    padrao = PADROES.find(p => p.id === id);
    $('#re-desc').textContent = padrao.desc;
    if (rodando) parar(false);
  });
  $('#re-desc').textContent = padrao.desc;
  $('#re-iniciar').addEventListener('click', () => { if (rodando) parar(false); else iniciar(); });
  VX.on('rota', id => { if (id !== 'respiracao' && rodando) parar(false); });
  desenhar(0.15);
})();
