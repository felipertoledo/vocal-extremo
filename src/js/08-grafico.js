'use strict';
/* Gráficos pequenos em SVG para o diário e o cronômetro. viewBox fixo de 700 x 170. */
VX.graf = (function () {
  const { svg } = VX;
  const ML = 40, MR = 12, MT = 14, MB = 28, W = 700, H = 170;
  const COR = { eixo: '#3b322e', txt: '#8a7e70', barra: '#d24c34', ponto: '#c9a24a', tinta: '#ebe3d5' };

  function teto(max) {
    if (max <= 0) return 10;
    const passo = Math.pow(10, Math.floor(Math.log10(max)));
    return [1, 2, 2.5, 5, 10].map(k => k * passo).find(v => v >= max) || max;
  }
  function base(sv, max, unidade) {
    sv.textContent = '';
    const topo = teto(max), y = v => MT + (H - MT - MB) * (1 - v / topo);
    for (let k = 0; k <= 2; k++) {
      const v = topo * k / 2;
      sv.append(svg('line', { x1: ML, x2: W - MR, y1: y(v), y2: y(v), stroke: COR.eixo, 'stroke-width': 1 }));
      sv.append(svg('text', { x: ML - 6, y: y(v) + 4, 'text-anchor': 'end', 'font-size': 12, fill: COR.txt, 'font-family': 'Barlow, sans-serif' }, String(v).replace('.', ',') + (k === 2 ? ' ' + unidade : '')));
    }
    return y;
  }
  const rotulo = (sv, x, t) => sv.append(svg('text', { x, y: H - 8, 'text-anchor': 'middle', 'font-size': 12, fill: COR.txt, 'font-family': 'Barlow, sans-serif' }, t));

  /* itens: [{r: rótulo, v: valor}] */
  function barras(sv, itens, unidade) {
    const y = base(sv, Math.max(10, ...itens.map(i => i.v || 0)), unidade);
    const passo = (W - ML - MR) / itens.length, larg = Math.min(34, passo * 0.62);
    itens.forEach((it, i) => {
      const x = ML + passo * (i + 0.5);
      if (it.v > 0) sv.append(svg('rect', { x: x - larg / 2, y: y(it.v), width: larg, height: y(0) - y(it.v), rx: 2, fill: COR.barra }));
      if (it.r) rotulo(sv, x, it.r);
    });
  }
  function linha(sv, itens, unidade) {
    if (!itens.length) { sv.textContent = ''; return; }
    const y = base(sv, Math.max(...itens.map(i => i.v)) * 1.15, unidade);
    const passo = (W - ML - MR) / Math.max(1, itens.length), x = i => ML + passo * (i + 0.5);
    if (itens.length > 1) sv.append(svg('polyline', { points: itens.map((it, i) => x(i) + ',' + y(it.v)).join(' '), fill: 'none', stroke: COR.barra, 'stroke-width': 2 }));
    itens.forEach((it, i) => {
      const ultimo = i === itens.length - 1;
      sv.append(svg('circle', { cx: x(i), cy: y(it.v), r: ultimo ? 5 : 3.5, fill: ultimo ? COR.ponto : COR.barra }));
      if (ultimo) sv.append(svg('text', { x: x(i), y: y(it.v) - 10, 'text-anchor': 'middle', 'font-size': 13, 'font-weight': 600, fill: COR.tinta, 'font-family': 'Barlow, sans-serif' }, String(it.v).replace('.', ',')));
      if (it.r) rotulo(sv, x(i), it.r);
    });
  }
  return { barras, linha };
})();
