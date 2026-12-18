'use strict';
/* Laringe interativa: vista superior esquemática, em câmera lenta. */
VX.widgets = VX.widgets || {};
VX.widgets.laringe = function (raiz) {
  const { el, svg } = VX;
  const CX = 200, TAU = Math.PI * 2;
  const abre = (t, f, duty = 0.5) => { const x = (t * f) % 1; return x < duty ? Math.sin(Math.PI * x / duty) : 0; };
  const ruido = n => { const s = Math.sin(n * 127.1) * 43758.5453; return s - Math.floor(s); };

  const MODOS = [
    { id: 'respirar', nome: 'Respiração', vibra: [],
      pose: { pT: 34, mT: 24, pF: 46, mF: 44, ary: 52, aryY: 0, epi: 0, rim: 0 },
      vib: t => ({ pT: 3 * Math.sin(TAU * 0.25 * t), mT: 2 * Math.sin(TAU * 0.25 * t) }),
      titulo: 'Respiração',
      txt: 'As pregas vocais se afastam e abrem a glote. Nada vibra. Entre um grito e outro, é assim que a laringe deve ficar: aberta e quieta.',
      fonte: 'Posição de repouso respiratório.' },
    { id: 'limpa', nome: 'Voz limpa', vibra: ['vocal'], som: { fonte: 'limpa', forma: 'a' },
      pose: { pT: 2, mT: 0, pF: 40, mF: 38, ary: 31, aryY: 0, epi: 0, rim: 0 },
      vib: t => ({ mT: 5 * abre(t, 5) }),
      titulo: 'Voz limpa',
      txt: 'As pregas vocais se encostam e o ar as faz vibrar de forma regular, de 100 a 300 vezes por segundo na fala e no canto. As pregas vestibulares ficam afastadas, fora do caminho.',
      fonte: 'Fonação modal. A animação está em câmera lenta.' },
    { id: 'fry', nome: 'Fry', vibra: ['vocal'], som: { fonte: 'fry', forma: 'a' },
      pose: { pT: 1, mT: 0, pF: 30, mF: 25, ary: 30, aryY: 0, epi: 0, rim: 0.1 },
      vib: t => { const c = Math.floor(t * 2.2), x = (t * 2.2) % 1, d = 0.1 + 0.25 * ruido(c); return { mT: 4 * (x < 0.16 ? Math.sin(Math.PI * x / 0.16) : (x > d + 0.2 && x < d + 0.34 ? 0.7 * Math.sin(Math.PI * (x - d - 0.2) / 0.14) : 0)) }; },
      titulo: 'Fry',
      txt: 'As pregas vocais ficam curtas, grossas e frouxas, fechadas quase o tempo todo. Abrem em pulsos lentos e irregulares, muitas vezes aos pares. É a crepitação que serve de matéria-prima ao fry scream.',
      fonte: 'Descrição clássica do registro de pulso. Na escola CVT, o efeito no nível das pregas vocais se chama creaking [2, 33].' },
    { id: 'distorcao', nome: 'False cord', vibra: ['falsa'], som: { fonte: 'falsa', forma: 'a' },
      pose: { pT: 6, mT: 3, pF: 20, mF: 8, ary: 32, aryY: 0, epi: 0.05, rim: 0.15 },
      vib: t => ({ mT: 3 * abre(t, 5), mF: 7 * ruido(Math.floor(t * 2.3)) * abre(t, 2.3, 0.7) - 4 * abre(t + 0.2, 2.3, 0.3) }),
      titulo: 'Distortion, a base do false cord',
      txt: 'As pregas vestibulares se aproximam e vibram sobre as pregas vocais. As verdadeiras continuam trabalhando por baixo, menos apertadas que na voz limpa.',
      fonte: 'Laringoestroboscopia em 20 cantores [1]. Sinal das pregas vocais inalterado na eletroglotografia [2]. Menor adução no growl de cantores de metal [4].' },
    { id: 'sub', nome: 'Subharmônico', vibra: ['falsa', 'vocal'], som: { fonte: 'sub', forma: 'o' },
      pose: { pT: 3, mT: 0, pF: 20, mF: 13, ary: 31, aryY: 0, epi: 0.05, rim: 0.1 },
      vib: t => ({ mT: 5 * abre(t, 5), mF: -11 * abre(t, 2.5, 0.42) }),
      titulo: 'Subharmônico, o canto de garganta',
      txt: 'As pregas vestibulares vibram na metade da frequência das pregas vocais e tapam um fechamento sim, um não. O ouvido passa a escutar uma oitava abaixo.',
      fonte: 'Filmagem em alta velocidade do kargyraa [9] e do canto sardo [10].' },
    { id: 'rattle', nome: 'Rattle', vibra: ['ari'], som: { fonte: 'rattle', forma: 'a' },
      pose: { pT: 2, mT: 0, pF: 34, mF: 30, ary: 31, aryY: -4, epi: 0.1, rim: 0.2 },
      vib: t => ({ mT: 4 * abre(t, 5), ary: 3.5 * Math.sin(TAU * 3.4 * t) - 1 }),
      titulo: 'Rattle',
      txt: 'As aritenoides vibram uma contra a outra, na parte de trás da laringe. O som é um chocalho que se soma à nota.',
      fonte: 'Laringoestroboscopia em 20 cantores [1].' },
    { id: 'growl', nome: 'Growl', vibra: ['ari', 'epi'], som: { fonte: 'growl', forma: 'o' },
      pose: { pT: 4, mT: 2, pF: 30, mF: 22, ary: 33, aryY: -46, epi: 1, rim: 0.55 },
      vib: t => ({ aryY: 4.5 * Math.sin(TAU * 3 * t), mT: 3 * abre(t, 5) }),
      titulo: 'Growl, no sentido da escola CVT',
      txt: 'A epiglote se inclina para trás e as aritenoides vibram contra ela. A entrada da laringe fica estreita de frente para trás. Na ressonância, essa postura vem com laringe baixa e língua retraída.',
      fonte: 'Laringoestroboscopia [1] e ressonância 3D de um cantor [12].' },
    { id: 'grunt', nome: 'Grunt', vibra: ['ari', 'epi', 'falsa', 'rim'], som: { fonte: 'grunt', forma: 'grave' },
      pose: { pT: 6, mT: 3, pF: 26, mF: 16, ary: 34, aryY: -20, epi: 0.5, rim: 0.5 },
      vib: t => { const s = Math.sin(TAU * 1.5 * t), r = ruido(Math.floor(t * 1.5)); return { rim: 0.32 * s, mF: 9 * s * (0.6 + 0.4 * r), epi: 0.1 * s, aryY: 5 * s, mT: 4 * abre(t, 3.5) }; },
      titulo: 'Grunt, o gutural',
      txt: 'Toda a estrutura acima das pregas vocais vibra em frequência baixa, com grande amplitude de vibração das próprias pregas vocais e movimento marcante das pregas ariepiglóticas. É o parente mais próximo do gutural do death metal.',
      fonte: 'Laringoestroboscopia em 20 cantores [1].' }
  ];

  /* ----- desenho ----- */
  const COR = { mucosa: '#5d2329', lume: '#150909', vocal: '#eee4d0', vocalB: '#c9bda6', falsa: '#b0494f', ari: '#c2666a', rim: '#a3434a', epi: '#d7a58c', luz: '#f2c14e', txt: '#b8ac9b' };
  const s = svg('svg', { viewBox: '38 0 476 400', role: 'img', 'aria-label': 'Laringe vista de cima, com a epiglote no alto e as aritenoides embaixo' });
  s.append(svg('path', { d: `M${CX - 108} 118Q${CX} 20 ${CX + 108} 118Q${CX + 150} 220 ${CX + 78} 322Q${CX} 372 ${CX - 78} 322Q${CX - 150} 220 ${CX - 108} 118Z`, fill: COR.mucosa }));
  s.append(svg('ellipse', { cx: CX, cy: 226, rx: 58, ry: 82, fill: COR.lume }));
  const P = {};
  const peca = (nome, tag, attrs) => { P[nome] = svg(tag, attrs); s.append(P[nome]); return P[nome]; };
  peca('vocalE', 'path', { fill: COR.vocal, stroke: COR.vocalB, 'stroke-width': 1.5 });
  peca('vocalD', 'path', { fill: COR.vocal, stroke: COR.vocalB, 'stroke-width': 1.5 });
  peca('falsaE', 'path', { fill: COR.falsa, 'fill-opacity': 0.93, stroke: 'none', 'stroke-width': 2.5 });
  peca('falsaD', 'path', { fill: COR.falsa, 'fill-opacity': 0.93, stroke: 'none', 'stroke-width': 2.5 });
  peca('rimE', 'path', { fill: 'none', stroke: COR.rim, 'stroke-width': 15, 'stroke-linecap': 'round' });
  peca('rimD', 'path', { fill: 'none', stroke: COR.rim, 'stroke-width': 15, 'stroke-linecap': 'round' });
  peca('ariE', 'g', {}); peca('ariD', 'g', {});
  ['ariE', 'ariD'].forEach((n, i) => {
    const l = i ? 1 : -1;
    P[n].append(svg('ellipse', { cx: 0, cy: 0, rx: 30, ry: 24, fill: COR.ari }), svg('circle', { cx: l * 17, cy: -18, r: 9, fill: COR.ari }), svg('circle', { cx: l * -6, cy: -22, r: 7, fill: COR.ari }));
  });
  peca('epi', 'g', {});
  P.epi.append(svg('path', { d: `M${CX - 100} 124Q${CX} 34 ${CX + 100} 124Q${CX + 70} 104 ${CX} 100Q${CX - 70} 104 ${CX - 100} 124Z`, fill: COR.epi }));
  P.epiBojo = svg('ellipse', { cx: CX, cy: 112, rx: 46, ry: 20, fill: COR.epi });
  P.epi.append(P.epiBojo);

  const rotulos = [
    { k: 'epi', t: 'Epiglote', y: 62, de: [CX + 78, 92] },
    { k: 'rim', t: 'Prega ariepiglótica', y: 142, de: [CX + 118, 190] },
    { k: 'falsa', t: 'Prega vestibular', y: 204, de: [CX + 62, 214] },
    { k: 'vocal', t: 'Prega vocal', y: 258, de: [CX + 16, 250] },
    { k: 'ari', t: 'Aritenoide', y: 334, de: [CX + 52, 326] }
  ];
  const R = {};
  rotulos.forEach(r => {
    const linha = svg('line', { x1: r.de[0], y1: r.de[1], x2: CX + 166, y2: r.y - 5, stroke: COR.txt, 'stroke-width': 1, 'stroke-opacity': 0.6 });
    const texto = svg('text', { x: CX + 172, y: r.y, 'font-size': 16, fill: COR.txt }, r.t);
    s.append(linha, texto);
    R[r.k] = { linha, texto };
  });
  s.append(svg('text', { x: CX, y: 16, 'font-size': 12, 'text-anchor': 'middle', fill: COR.txt, 'letter-spacing': 2 }, 'FRENTE'));
  s.append(svg('text', { x: CX, y: 392, 'font-size': 12, 'text-anchor': 'middle', fill: COR.txt, 'letter-spacing': 2 }, 'TRÁS'));

  function banda(l, a, p, m, y2, larg, bojo, topo) {
    const ax = CX + l * a.x, px = CX + l * p, mx = CX + l * m, cx = 2 * mx - 0.5 * (ax + px);
    return `M${ax} ${a.y}Q${cx.toFixed(1)} 226 ${px.toFixed(1)} ${y2}L${(CX + l * (p + larg)).toFixed(1)} ${y2 + 6}Q${CX + l * bojo} 224 ${CX + l * topo.x} ${topo.y}Z`;
  }
  function desenhar(e) {
    const pF = Math.max(e.pF, 3), mF = Math.max(e.mF, 1), mT = Math.max(e.mT, 0), pT = Math.max(e.pT, 0.5);
    P.vocalE.setAttribute('d', banda(-1, { x: 1, y: 160 }, pT, mT, 290, 38, 74, { x: 6, y: 156 }));
    P.vocalD.setAttribute('d', banda(1, { x: 1, y: 160 }, pT, mT, 290, 38, 74, { x: 6, y: 156 }));
    P.falsaE.setAttribute('d', banda(-1, { x: 7, y: 150 }, pF, mF, 294, 34, 104, { x: 14, y: 146 }));
    P.falsaD.setAttribute('d', banda(1, { x: 7, y: 150 }, pF, mF, 294, 34, 104, { x: 14, y: 146 }));
    const ay = 322 + e.aryY, ax = Math.max(e.ary, 27);
    P.ariE.setAttribute('transform', `translate(${CX - ax} ${ay})`);
    P.ariD.setAttribute('transform', `translate(${CX + ax} ${ay})`);
    const dy = 110 * e.epi, rim = VX.clamp(e.rim, 0, 1);
    P.epi.setAttribute('transform', `translate(0 ${dy.toFixed(1)})`);
    P.epiBojo.setAttribute('ry', (20 + 18 * e.epi).toFixed(1));
    [-1, 1].forEach(l => {
      const d = `M${CX + l * (98 - 16 * rim)} ${(122 + dy * 0.75).toFixed(1)}Q${CX + l * (134 - 54 * rim)} ${(214 + dy * 0.3).toFixed(1)} ${CX + l * (ax + 26)} ${ay - 12}`;
      (l < 0 ? P.rimE : P.rimD).setAttribute('d', d);
    });
  }
  function destacar(lista) {
    const on = k => lista.includes(k);
    [P.vocalE, P.vocalD].forEach(p => p.setAttribute('stroke', on('vocal') ? COR.luz : COR.vocalB));
    [P.falsaE, P.falsaD].forEach(p => p.setAttribute('stroke', on('falsa') ? COR.luz : 'none'));
    [P.rimE, P.rimD].forEach(p => p.setAttribute('stroke', on('rim') ? '#c9825a' : COR.rim));
    [P.ariE, P.ariD].forEach(g => VX.$$('*', g).forEach(c => { c.setAttribute('stroke', on('ari') ? COR.luz : 'none'); c.setAttribute('stroke-width', 2.5); }));
    VX.$$('*', P.epi).forEach(c => { c.setAttribute('stroke', on('epi') ? COR.luz : 'none'); c.setAttribute('stroke-width', 2.5); });
    for (const k in R) {
      R[k].texto.setAttribute('fill', on(k) ? COR.luz : COR.txt);
      R[k].texto.setAttribute('font-weight', on(k) ? 600 : 400);
      R[k].linha.setAttribute('stroke', on(k) ? COR.luz : COR.txt);
    }
  }

  /* ----- painel de texto ----- */
  const seg = el('div', { class: 'seg', role: 'group', 'aria-label': 'Som a mostrar' });
  const titulo = el('h4'), txt = el('p'), fonte = el('p', { class: 'fonte' });
  const ouvir = el('button', { class: 'btn', type: 'button', text: 'Ouvir o modelo' });
  const nota = el('p', { class: 'fonte', text: 'Esquema didático. A anatomia real varia de pessoa para pessoa, a câmera lenta não está em escala e o som é um modelo sintético.' });
  raiz.append(el('div', { class: 'w-grade' }, el('div', null, s), el('div', { class: 'w-leg' }, seg, titulo, txt, el('div', { class: 'linha', style: 'margin:4px 0 12px' }, ouvir), fonte, nota)));

  let modo = MODOS[1], base = Object.assign({}, modo.pose), raf = 0, t0 = performance.now();
  function aplicar(m) {
    modo = m;
    titulo.textContent = m.titulo; txt.textContent = m.txt; fonte.textContent = m.fonte;
    ouvir.disabled = !m.som;
    ouvir.textContent = 'Ouvir o modelo';
    destacar(m.vibra);
    if (VX.sint.ativo() && VX.sint.ativo().dono === raiz) VX.sint.parar();
    if (VX.reduzMovimento()) { base = Object.assign({}, m.pose); quadroFixo(); }
  }
  function estado(t) {
    const v = modo.vib(t), e = {};
    for (const k in base) e[k] = base[k] + (v[k] || 0);
    return e;
  }
  function quadroFixo() { desenhar(estado(0.11)); }
  function quadro(agora) {
    for (const k in base) base[k] += (modo.pose[k] - base[k]) * 0.14;
    desenhar(estado((agora - t0) / 1000));
    raf = requestAnimationFrame(quadro);
  }
  VX.seg(seg, MODOS.map(m => ({ v: m.id, t: m.nome })), modo.id, id => aplicar(MODOS.find(m => m.id === id)));
  ouvir.addEventListener('click', () => {
    const a = VX.sint.ativo();
    if (a && a.dono === raiz) { VX.sint.parar(); return; }
    if (modo.som && VX.sint.tocar(Object.assign({ dur: 3.2, dono: raiz }, modo.som))) ouvir.textContent = 'Parar';
  });
  VX.on('sint', v => { if (!v || v.dono !== raiz) ouvir.textContent = 'Ouvir o modelo'; });

  aplicar(modo);
  quadroFixo();
  function vigiar() {
    cancelAnimationFrame(raf); raf = 0;
    if (raiz.offsetParent !== null && !VX.reduzMovimento()) raf = requestAnimationFrame(quadro);
  }
  VX.on('rota', vigiar);
  vigiar();
};
