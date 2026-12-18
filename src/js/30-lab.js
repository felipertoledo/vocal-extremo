'use strict';
/* Laboratório de timbre: corte lateral esquemático do trato vocal, escolha de fonte e espectro. */
VX.widgets = VX.widgets || {};
VX.widgets.lab = function (raiz) {
  const { el, svg, lerp } = VX;
  const TEC = '#4d3732', AR = '#0d0909', OSSO = '#7a6457', DENTE = '#efe6d4', CART = '#c9a58f', LINGUA = '#b8493c', LABIO = '#d0685d', ESC = '#1d0f0c', TXT = '#d9cfbf', CHAPA = '#1b1716';
  const uid = 'vxlab' + (VX.widgets.lab.n = (VX.widgets.lab.n || 0) + 1);

  const POSES = {
    neutro:  { nome: 'Neutro', jaw: 4, ab: 6, red: 0, sor: 0, tx: 118, ty: 222, hx: 170, hy: 196, bx: 246, by: 250, veu: 1, lar: 0, epi: 0,
      txt: 'Boca e língua em repouso, como num "â" relaxado. É o ponto de partida para comparar.' },
    medio:   { nome: 'Médio aberto', jaw: 10, ab: 22, red: 0, sor: 0.3, tx: 116, ty: 232, hx: 176, hy: 214, bx: 244, by: 254, veu: 1, lar: 0, epi: 0.1,
      txt: 'Mandíbula aberta, língua baixa e à frente. O primeiro formante sobe e o som fica aberto, entre "a" e "é". É o formato do grito médio.' },
    grave:   { nome: 'Grave', jaw: 9, ab: 10, red: 1, sor: 0, tx: 128, ty: 238, hx: 206, hy: 214, bx: 258, by: 258, veu: 1, lar: 1, epi: 0.5,
      txt: 'Lábios para a frente, língua recuada e laringe baixa. O tubo fica comprido e largo e todos os formantes descem. A mesma fonte passa a soar um andar abaixo.' },
    agudo:   { nome: 'Agudo', jaw: 5, ab: 10, red: 0, sor: 1, tx: 114, ty: 220, hx: 152, hy: 182, bx: 238, by: 246, veu: 1, lar: -1, epi: 0.2,
      txt: 'Cantos da boca abertos, língua alta e à frente, laringe alta. Tubo curto, segundo formante lá em cima. A mesma fonte soa fina e cortante.' },
    tunel:   { nome: 'Tunnel', jaw: 11, ab: 3, red: 1, sor: 0, tx: 142, ty: 244, hx: 214, hy: 222, bx: 260, by: 262, veu: 1, lar: 0.8, epi: 0.4,
      txt: 'Lábios quase fechados na frente de uma boca grande por dentro, com a língua recuada. Sobra uma ressonância grave dominante e os agudos somem. É o som oco do tunnel throat.' },
    guincho: { nome: 'Pig squeal', jaw: 3, ab: 4, red: 0.7, sor: 0, tx: 116, ty: 222, hx: 160, hy: 176, bx: 240, by: 244, veu: 1, lar: -0.8, epi: 0.2,
      txt: 'Língua arqueada quase tocando o céu da boca e lábios em bico pequeno. O canal estreito concentra a energia entre 2,5 e 3 kHz. É o guincho.' },
    goblin:  { nome: 'Goblin', jaw: 8, ab: 18, red: 0, sor: 1, tx: 114, ty: 224, hx: 158, hy: 186, bx: 240, by: 246, veu: 0.45, lar: -1, epi: 0.7,
      txt: 'Boca aberta para os lados, língua alta, tubo epilaríngeo estreitado e véu um pouco baixo. Muito brilho entre 2 e 3,5 kHz, com cor nasal.' },
    berro:   { nome: 'Berro', jaw: 14, ab: 40, red: 0, sor: 0.4, tx: 114, ty: 240, hx: 178, hy: 224, bx: 246, by: 256, veu: 1, lar: -0.3, epi: 0.3,
      txt: 'Mandíbula bem aberta, língua plana, laringe um pouco alta. Primeiro formante no máximo. É o formato da voz de chamada e do berro hardcore.' }
  };
  const ORDEM = ['neutro', 'medio', 'grave', 'agudo', 'tunel', 'guincho', 'goblin', 'berro'];
  const FONTES = [['limpa', 'Voz limpa'], ['fry', 'Fry'], ['sub', 'Subharmônico'], ['falsa', 'False cord'], ['caos', 'Irregular']];
  const NUM = ['jaw', 'ab', 'red', 'sor', 'tx', 'ty', 'hx', 'hy', 'bx', 'by', 'veu', 'lar', 'epi', 'ff'];

  /* ----- desenho estático ----- */
  const s = svg('svg', { viewBox: '44 0 440 430', role: 'img', 'aria-label': 'Corte lateral esquemático da cabeça e do pescoço, com lábios à esquerda, língua, véu palatino, faringe e laringe' });
  const grad = (id, x2, y2, de, ate) => svg('linearGradient', { id: uid + id, x1: 0, y1: 0, x2, y2 },
    svg('stop', { offset: 0, 'stop-color': CHAPA, 'stop-opacity': de }), svg('stop', { offset: 1, 'stop-color': CHAPA, 'stop-opacity': ate }));
  s.append(
    svg('defs', null, grad('x', 1, 0, 0, 1), grad('y', 0, 1, 1, 0)),
    /* silhueta: testa, nariz, lábio de cima, pescoço. O queixo é desenhado pela mandíbula, que se move. */
    svg('path', { d: 'M150 0C122 14 104 48 102 84Q100 100 96 112L62 152Q52 164 62 172L84 178Q74 188 73 198L94 208L140 236L152 330Q190 352 198 384L202 430L484 430L484 0Z', fill: TEC }),
    svg('rect', { x: 326, y: 0, width: 158, height: 430, fill: 'url(#' + uid + 'x)' }),
    svg('rect', { x: 44, y: 0, width: 440, height: 46, fill: 'url(#' + uid + 'y)' })
  );
  /* coluna cervical, só como referência de posição */
  [2, 0, -1, -1, 0, 2, 4].forEach((dx, i) => s.append(svg('rect', { x: 291 + dx, y: 178 + i * 36, width: 28, height: 29, rx: 5, fill: OSSO, 'fill-opacity': 0.42 })));
  s.append(
    svg('path', { d: 'M74 166Q100 124 160 120L250 126Q276 132 276 166L205 150L112 168Z', fill: AR, 'fill-opacity': 0.9 }),
    svg('path', { d: 'M94 207L104 199Q120 170 150 166L205 166L276 172L276 430L246 430L246 300L240 312L128 292L92 244Z', fill: AR }),
    svg('path', { d: 'M116 169L205 151.5L205 164.5L150 164.5Q128 166 117 176Z', fill: OSSO, 'fill-opacity': 0.55 })
  );
  const D = {};
  const novo = (k, tag, a) => { D[k] = svg(tag, a); s.append(D[k]); return D[k]; };
  novo('caixa', 'rect', { x: 212, width: 36, height: 54, rx: 7, fill: CART, 'fill-opacity': 0.38 });
  novo('falsaF', 'polygon', { fill: '#b5483f' }); novo('falsaT', 'polygon', { fill: '#b5483f' });
  novo('vocalF', 'polygon', { fill: DENTE }); novo('vocalT', 'polygon', { fill: DENTE });
  novo('epi', 'path', { fill: 'none', stroke: CART, 'stroke-width': 7, 'stroke-linecap': 'round' });
  novo('veu', 'path', { fill: 'none', stroke: '#8a5a52', 'stroke-width': 13, 'stroke-linecap': 'round' });
  novo('jaw', 'polygon', { fill: TEC });
  novo('liga', 'polygon', { fill: TEC });
  novo('ligaC', 'polygon', { fill: TEC });
  novo('denteB', 'polygon', { fill: DENTE });
  s.append(svg('polygon', { points: '98,199 107,199 105,215 100,215', fill: DENTE }));
  novo('lingua', 'path', { fill: LINGUA, stroke: '#7c2f27', 'stroke-width': 1.5 });
  novo('labioC', 'ellipse', { fill: LABIO }); novo('labioB', 'ellipse', { fill: LABIO });
  /* rótulos: os da direita têm linha-guia até a estrutura */
  const FS = 15;
  novo('tLingua', 'text', { 'font-size': FS, fill: ESC, 'font-weight': 600, 'text-anchor': 'middle' }).textContent = 'língua';
  novo('tJaw', 'text', { 'font-size': FS - 1, fill: TXT, 'fill-opacity': 0.75, 'text-anchor': 'middle' }).textContent = 'mandíbula';
  s.append(svg('text', { x: 172, y: 146, 'font-size': FS - 1, fill: TXT, 'fill-opacity': 0.75, 'text-anchor': 'middle' }, 'cavidade nasal'));
  const GUIAS = [['veu', 'véu palatino'], ['far', 'faringe'], ['epi', 'epiglote'], ['fal', 'pregas vestibulares'], ['voc', 'pregas vocais'], ['tra', 'traqueia']];
  const guia = {};
  GUIAS.forEach(g => {
    const l = svg('line', { stroke: TXT, 'stroke-opacity': 0.45, 'stroke-width': 0.9 });
    const c = svg('circle', { r: 2.4, fill: TXT });
    const t = svg('text', { x: 344, 'font-size': FS, fill: TXT, 'font-weight': g[0] === 'voc' ? 600 : 400 }, g[1]);
    s.append(l, c, t);
    guia[g[0]] = { l, c, t };
  });
  function ligar(k, x, y, ty) {
    const g = guia[k];
    g.c.setAttribute('cx', x.toFixed(1)); g.c.setAttribute('cy', y.toFixed(1));
    g.l.setAttribute('x1', x.toFixed(1)); g.l.setAttribute('y1', y.toFixed(1));
    g.l.setAttribute('x2', 339); g.l.setAttribute('y2', (ty - 4.5).toFixed(1));
    g.t.setAttribute('y', ty.toFixed(1));
  }

  function desenhar(p) {
    const th = -p.jaw * Math.PI / 180, c = Math.cos(th), sn = Math.sin(th);
    const r = (x, y) => [290 + (x - 290) * c - (y - 170) * sn, 170 + (x - 290) * sn + (y - 170) * c];
    const pts = a => a.map(q => r(q[0], q[1]).map(v => v.toFixed(1)).join(',')).join(' ');
    const dj = x => r(x, 240)[1] - 240;
    const dl = 18 * p.lar;
    D.jaw.setAttribute('points', pts([[84, 228], [76, 246], [82, 268], [106, 288], [200, 318], [244, 304], [262, 240], [140, 232], [108, 230]]));
    D.denteB.setAttribute('points', pts([[100, 216], [107, 216], [108, 232], [101, 232]]));
    /* Lábios: o de baixo nasce no queixo e acompanha a mandíbula. Quando a pose pede uma abertura menor do que a mandíbula daria, os dois se esticam para se encontrar. */
    const base = r(84, 228);
    const rx = 12 + 5 * p.red - 3 * p.sor, ry = 8 - 2 * p.sor;
    const lxU = 80 - 10 * p.red + 5 * p.sor;
    const natural = Math.max(0, (base[1] - 10 - ry) - (201 + ry));
    const ab = Math.min(p.ab, natural + 3), falta = Math.max(0, natural - ab);
    const yU = 201 + falta * 0.4, yL = base[1] - 10 - falta * 0.6;
    const lxL = lerp(lxU, base[0] - 4 - 10 * p.red + 5 * p.sor, natural > 0 ? VX.clamp(ab / natural, 0, 1) : 0);
    const a1 = r(108, 236), a2 = r(80, 250), f1 = v => v.toFixed(1);
    D.liga.setAttribute('points', `${f1(lxL - 9)},${f1(yL)} ${f1(lxL + 13)},${f1(yL)} ${f1(a1[0])},${f1(a1[1])} ${f1(a2[0])},${f1(a2[1])}`);
    D.ligaC.setAttribute('points', `72,192 99,205 ${f1(lxU + 13)},${f1(yU)} ${f1(lxU - 9)},${f1(yU)}`);
    D.labioC.setAttribute('cx', f1(lxU)); D.labioC.setAttribute('cy', f1(yU)); D.labioC.setAttribute('rx', f1(rx)); D.labioC.setAttribute('ry', f1(ry));
    D.labioB.setAttribute('cx', f1(lxL)); D.labioB.setAttribute('cy', f1(yL)); D.labioB.setAttribute('rx', f1(rx)); D.labioB.setAttribute('ry', f1(ry));
    const T = [p.tx, p.ty + dj(p.tx) * 0.9], H = [p.hx, p.hy + dj(p.hx) * 0.6], B = [p.bx, p.by + dj(p.bx) * 0.4 + dl * 0.3], R0 = [240, 304 + dl * 0.7], F = r(120, 240);
    const n = v => v.toFixed(1);
    D.lingua.setAttribute('d', `M${n(R0[0])} ${n(R0[1])}C${n(R0[0] + 12)} ${n(R0[1] - 26)} ${n(B[0] + 8)} ${n(B[1] + 26)} ${n(B[0])} ${n(B[1])}C${n(B[0] - 6)} ${n(B[1] - 26)} ${n(H[0] + 30)} ${n(H[1])} ${n(H[0])} ${n(H[1])}C${n(H[0] - 30)} ${n(H[1])} ${n(T[0] + 24)} ${n(T[1] - 12)} ${n(T[0])} ${n(T[1])}Q${n(T[0] - 7)} ${n(T[1] + 9)} ${n(T[0] + 6)} ${n(T[1] + 15)}L${n(F[0])} ${n(F[1])}Z`);
    D.tLingua.setAttribute('x', n(H[0] + 8)); D.tLingua.setAttribute('y', n(H[1] + 46));
    const vx = lerp(242, 266, p.veu), vy = lerp(226, 186, p.veu);
    D.veu.setAttribute('d', `M206 161Q236 ${n(166 + 14 * (1 - p.veu))} ${n(vx)} ${n(vy)}`);
    D.caixa.setAttribute('y', n(324 + dl));
    const y0 = 350 + dl, f0 = 331 + dl, a = 4 + 7 * p.ff;
    D.vocalF.setAttribute('points', `246,${n(y0 - 7)} 259,${n(y0)} 246,${n(y0 + 7)}`);
    D.vocalT.setAttribute('points', `276,${n(y0 - 7)} 263,${n(y0)} 276,${n(y0 + 7)}`);
    D.falsaF.setAttribute('points', `246,${n(f0 - 6)} ${n(248 + a)},${n(f0)} 246,${n(f0 + 6)}`);
    D.falsaT.setAttribute('points', `276,${n(f0 - 6)} ${n(274 - a)},${n(f0)} 276,${n(f0 + 6)}`);
    D.epi.setAttribute('d', `M247 ${n(320 + dl)}Q${n(242 + 10 * p.epi)} ${n(296 + dl)} ${n(246 + 20 * p.epi)} ${n(272 + dl + 4 * p.epi)}`);
    const mj = r(158, 282);
    D.tJaw.setAttribute('x', n(mj[0])); D.tJaw.setAttribute('y', n(mj[1]));
    ligar('veu', vx, vy, 196);
    ligar('far', 262, 246, 250);
    ligar('epi', 246 + 20 * p.epi, 272 + dl + 4 * p.epi, 290 + dl * 0.6);
    ligar('fal', 272, f0, f0 - 3);
    ligar('voc', 272, y0, y0 + 17);
    ligar('tra', 262, 412, 416);
  }

  /* ----- controles ----- */
  const segF = el('div', { class: 'seg', role: 'group', 'aria-label': 'Formato do trato vocal' });
  const segS = el('div', { class: 'seg', role: 'group', 'aria-label': 'Tipo de fonte' });
  const tocarB = el('button', { class: 'btn btn-forte', type: 'button', text: 'Tocar o modelo' });
  const titulo = el('h4'), txt = el('p');
  const cv = el('canvas', { class: 'tela', width: 1040, height: 260, role: 'img', 'aria-label': 'Espectro do som: frequência de 0 a 5 quilohertz na horizontal' });
  raiz.append(
    el('div', { class: 'w-grade' },
      el('div', null, s),
      el('div', { class: 'w-leg' },
        el('p', { class: 'rot', text: 'Formato do trato' }), segF,
        el('p', { class: 'rot', text: 'Fonte', style: 'margin-top:6px' }), segS,
        el('div', { class: 'linha', style: 'margin:4px 0 6px' }, tocarB),
        titulo, txt)),
    el('div', { style: 'margin-top:14px' }, cv,
      el('p', { class: 'fonte fraco', style: 'margin:8px 0 0', text: 'Linha dourada: resposta do filtro para o formato escolhido. Barras vermelhas: o som tocando. É um modelo sintético para ouvir o princípio, não uma voz real.' })));

  let formaId = 'medio', fonteId = 'falsa';
  const atual = {}, alvo = {};
  const meta = () => Object.assign({}, POSES[formaId], { ff: (fonteId === 'falsa' || fonteId === 'sub') ? 1 : 0 });
  NUM.forEach(k => { atual[k] = meta()[k]; });
  let raf = 0, dados = null;

  const meu = () => { const a = VX.sint.ativo(); return a && a.dono === raiz ? a : null; };
  function espectro() {
    const W = cv.width, Hh = cv.height, base = Hh - 34, alto = base - 14, g = cv.getContext('2d');
    const f = VX.sint.FORMAS[formaId], L = f.L || [80, 100, 140, 200];
    g.clearRect(0, 0, W, Hh);
    g.font = '20px Barlow, "Segoe UI", sans-serif';
    g.lineWidth = 1; g.strokeStyle = '#3b322e'; g.fillStyle = '#8a7e70';
    for (let k = 0; k <= 5; k++) {
      const x = k / 5 * W;
      g.beginPath(); g.moveTo(x + 0.5, 0); g.lineTo(x + 0.5, base); g.stroke();
      g.fillText(k ? k + ' kHz' : '0', Math.min(x + 6, W - 62), Hh - 9);
    }
    const a = meu();
    if (a) {
      const an = VX.som.analisador();
      if (!dados || dados.length !== an.frequencyBinCount) dados = new Uint8Array(an.frequencyBinCount);
      an.getByteFrequencyData(dados);
      const sr = a.ctx.sampleRate;
      g.fillStyle = 'rgba(210,76,52,0.8)';
      for (let x = 0; x < W; x += 6) {
        const bin = Math.min(dados.length - 1, Math.round((x / W * 5000) / (sr / 2) * dados.length));
        const v = dados[bin] / 255;
        g.fillRect(x, base - v * alto, 4, v * alto);
      }
    }
    g.beginPath();
    for (let x = 0; x <= W; x += 4) {
      const fr = x / W * 5000;
      let m = 0;
      for (let i = 0; i < 4; i++) m += f.G[i] / Math.sqrt(1 + Math.pow((fr - f.F[i]) / (L[i] * 0.9), 2));
      m *= Math.pow(10, (f.shelf * Math.min(1, fr / 3000)) / 40);
      const y = base - Math.min(1, m) * alto * 0.92;
      if (x) g.lineTo(x, y); else g.moveTo(x, y);
    }
    g.strokeStyle = '#c9a24a'; g.lineWidth = 3; g.stroke();
    g.fillStyle = '#ebe3d5';
    ['F1', 'F2', 'F3'].forEach((t, i) => g.fillText(t, VX.clamp(f.F[i] / 5000 * W - 11, 2, W - 30), 22));
  }
  function quadro() {
    let mexe = false;
    NUM.forEach(k => {
      const d = alvo[k] - atual[k];
      if (Math.abs(d) > 0.004) { atual[k] += d * (VX.reduzMovimento() ? 1 : 0.2); mexe = true; } else atual[k] = alvo[k];
    });
    desenhar(atual);
    espectro();
    raf = (mexe || meu()) && raiz.offsetParent !== null ? requestAnimationFrame(quadro) : 0;
  }
  const acorda = () => { if (!raf) raf = requestAnimationFrame(quadro); };
  function aplicar() {
    Object.assign(alvo, meta());
    titulo.textContent = POSES[formaId].nome;
    txt.textContent = POSES[formaId].txt;
    acorda();
  }
  function tocar() {
    if (VX.sint.tocar({ fonte: fonteId, forma: formaId, dono: raiz })) tocarB.textContent = 'Parar';
    acorda();
  }
  VX.seg(segF, ORDEM.map(k => ({ v: k, t: POSES[k].nome })), formaId, v => { formaId = v; aplicar(); if (meu()) VX.sint.forma(v, 0.08); });
  VX.seg(segS, FONTES.map(f => ({ v: f[0], t: f[1] })), fonteId, v => { fonteId = v; aplicar(); if (meu()) tocar(); });
  tocarB.addEventListener('click', () => { if (meu()) VX.sint.parar(); else tocar(); });
  VX.on('sint', v => { if (!v || v.dono !== raiz) { tocarB.textContent = 'Tocar o modelo'; acorda(); } });
  VX.on('rota', () => { if (raiz.offsetParent === null && meu()) VX.sint.parar(); else acorda(); });
  aplicar();
  desenhar(atual);
  espectro();
};
