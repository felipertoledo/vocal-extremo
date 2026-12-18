'use strict';
/* Sintetizador didático de fonte e filtro.
   Fonte: trem de pulsos com irregularidade, dobra de período, "porta" supraglótica e ruído.
   Filtro: banco de formantes em paralelo. É um modelo para ouvir o princípio, não uma voz real. */
VX.sint = (function () {
  const FONTES = {
    limpa:  { nome: 'Voz limpa',        f0: 110, jit: 0.006, shim: 0.03, ruido: 0.003, tilt: 1500, g: 1 },
    fry:    { nome: 'Fry',              f0: 46,  jit: 0.18,  shim: 0.3,  ruido: 0.003, tilt: 3200, duplo: 0.5, g: 1.5 },
    sub:    { nome: 'Subharmônico',     f0: 110, jit: 0.008, shim: 0.04, ruido: 0.008, tilt: 1700, sub: 0.78, g: 1.25 },
    falsa:  { nome: 'False cord',       f0: 100, jit: 0.04,  shim: 0.12, ruido: 0.028, tilt: 2000, porta: { f: 36, corte: 0.8, jit: 0.3, parte: 0.45 }, g: 1.2 },
    caos:   { nome: 'Fonte irregular',  f0: 150, jit: 0.55,  shim: 0.6,  ruido: 0.045, tilt: 3600, g: 0.95 },
    rattle: { nome: 'Rattle',           f0: 170, jit: 0.02,  shim: 0.08, ruido: 0.012, tilt: 2400, porta: { f: 68, corte: 0.6, jit: 0.15, parte: 0.3 }, g: 0.9 },
    growl:  { nome: 'Growl',            f0: 120, jit: 0.03,  shim: 0.1,  ruido: 0.02,  tilt: 2100, porta: { f: 52, corte: 0.85, jit: 0.2, parte: 0.4 }, g: 1.15 },
    grunt:  { nome: 'Grunt',            f0: 72,  jit: 0.08,  shim: 0.2,  ruido: 0.035, tilt: 1500, porta: { f: 24, corte: 0.9, jit: 0.35, parte: 0.5 }, g: 1.5 }
  };
  const LARG = [80, 100, 140, 200];
  const FORMAS = {
    neutro:  { nome: 'Neutro',          F: [520, 1500, 2500, 3500], G: [1, 0.5, 0.28, 0.12],  shelf: 0,   g: 1 },
    medio:   { nome: 'Médio aberto',    F: [680, 1400, 2500, 3500], G: [1, 0.55, 0.28, 0.13], shelf: 0,   g: 1 },
    grave:   { nome: 'Grave',           F: [400, 720, 2100, 2950],  G: [1, 0.55, 0.08, 0.03], shelf: -6,  g: 1.25 },
    agudo:   { nome: 'Agudo',           F: [420, 2250, 2900, 3700], G: [1, 0.5, 0.42, 0.2],   shelf: 4,   g: 1 },
    tunel:   { nome: 'Tunnel',          F: [360, 600, 2100, 2900],  G: [1, 0.75, 0.03, 0.01], shelf: -14, g: 1.5, L: [55, 60, 140, 200] },
    guincho: { nome: 'Pig squeal',      F: [330, 2500, 3100, 3700], G: [0.55, 1, 0.8, 0.3],   shelf: 6,   g: 1.1, L: [60, 110, 140, 200] },
    goblin:  { nome: 'Goblin',          F: [880, 1950, 2850, 3400], G: [1, 0.8, 0.75, 0.5],   shelf: 7,   g: 0.8 },
    berro:   { nome: 'Berro de chamada', F: [820, 1350, 2700, 3600], G: [1, 0.6, 0.4, 0.2],    shelf: 3,   g: 0.85 },
    a:       { nome: 'a', F: [750, 1250, 2500, 3500], G: [1, 0.55, 0.25, 0.12], shelf: 0, g: 0.95 },
    o:       { nome: 'ó', F: [560, 920, 2450, 3300],  G: [1, 0.6, 0.14, 0.06],  shelf: -3, g: 1.1 }
  };
  /* Ganho de cada combinação de fonte e formato. A tabela VX.sintNiveis (11-niveis.js) é medida por testes/calibrar.js,
     para todas as combinações soarem com volume parecido. Sem a tabela, vale a estimativa abaixo. */
  const BASE = 5.5;
  function nivelDe(fonteId, formaId) {
    const t = VX.sintNiveis, v = t && t[fonteId] && t[fonteId][formaId];
    return v || BASE * (FONTES[fonteId] || FONTES.limpa).g * (FORMAS[formaId] || FORMAS.neutro).g;
  }

  function gerar(ctx, p, seg) {
    const sr = ctx.sampleRate, xf = Math.floor(sr * 0.05), n = Math.floor(sr * seg), tot = n + xf;
    const d = new Float32Array(tot);
    let t = 0, k = 0, gIni = 0, gPer = p.porta ? sr / p.porta.f : 0;
    while (t < tot) {
      let per = sr / p.f0 * (1 + (Math.random() * 2 - 1) * p.jit);
      if (p.duplo && (k & 1)) per *= 1 - p.duplo * 0.55;
      let amp = 1 + (Math.random() * 2 - 1) * p.shim;
      if (p.sub && (k & 1)) amp *= 1 - p.sub;
      if (p.porta) {
        while (t >= gIni + gPer) { gIni += gPer; gPer = sr / p.porta.f * (1 + (Math.random() * 2 - 1) * p.porta.jit); }
        if ((t - gIni) / gPer < p.porta.parte) amp *= 1 - p.porta.corte;
      }
      const i = Math.floor(t);
      d[i] += amp;
      if (i + 1 < tot) d[i + 1] -= amp * 0.35;
      t += Math.max(12, per);
      k++;
    }
    if (p.ruido) for (let i = 0; i < tot; i++) d[i] += (Math.random() * 2 - 1) * p.ruido;
    for (let i = 0; i < xf; i++) { const w = i / xf; d[i] = d[i] * w + d[n + i] * (1 - w); }
    const buf = ctx.createBuffer(1, n, sr);
    buf.getChannelData(0).set(d.subarray(0, n));
    return buf;
  }

  /* Monta a cadeia num contexto qualquer (ao vivo ou offline). ganho: fixa o nível, usado só na calibração. */
  function montar(ctx, destino, fonteId, formaId, f0, ganho) {
    const p = Object.assign({}, FONTES[fonteId] || FONTES.limpa);
    if (f0) p.f0 = f0;
    const fm = FORMAS[formaId] || FORMAS.neutro;
    const src = ctx.createBufferSource();
    src.buffer = gerar(ctx, p, 2.6);
    src.loop = true;
    const pa = ctx.createBiquadFilter(); pa.type = 'highpass'; pa.frequency.value = 60;
    const tilt = ctx.createBiquadFilter(); tilt.type = 'lowpass'; tilt.frequency.value = p.tilt; tilt.Q.value = 0.5;
    const soma = ctx.createGain();
    const shelf = ctx.createBiquadFilter(); shelf.type = 'highshelf'; shelf.frequency.value = 3000; shelf.gain.value = fm.shelf;
    const nivel = ctx.createGain(); nivel.gain.value = ganho || nivelDe(fonteId, formaId);
    const env = ctx.createGain(); env.gain.value = 0;
    src.connect(pa); pa.connect(tilt);
    const filtros = [], ganhos = [];
    for (let i = 0; i < 4; i++) {
      const bp = ctx.createBiquadFilter(); bp.type = 'bandpass';
      bp.frequency.value = fm.F[i]; bp.Q.value = fm.F[i] / (fm.L || LARG)[i];
      const g = ctx.createGain(); g.gain.value = fm.G[i];
      tilt.connect(bp); bp.connect(g); g.connect(soma);
      filtros.push(bp); ganhos.push(g);
    }
    const seco = ctx.createGain(); seco.gain.value = 0.05;
    tilt.connect(seco); seco.connect(soma);
    soma.connect(shelf); shelf.connect(nivel); nivel.connect(env); env.connect(destino);
    return {
      src, env, p,
      forma(id, rampa) {
        const f = FORMAS[id];
        if (!f) return;
        const t = ctx.currentTime, tc = Math.max(0.01, rampa == null ? 0.07 : rampa);
        for (let i = 0; i < 4; i++) {
          filtros[i].frequency.setTargetAtTime(f.F[i], t, tc);
          filtros[i].Q.setTargetAtTime(f.F[i] / (f.L || LARG)[i], t, tc);
          ganhos[i].gain.setTargetAtTime(f.G[i], t, tc);
        }
        shelf.gain.setTargetAtTime(f.shelf, t, tc);
        nivel.gain.setTargetAtTime(ganho || nivelDe(fonteId, id), t, tc);
      }
    };
  }

  let voz = null, relogio = 0;

  function parar() {
    clearTimeout(relogio);
    if (!voz) return;
    const v = voz; voz = null;
    try {
      const c = v.ctx, t = c.currentTime;
      v.env.gain.cancelScheduledValues(t);
      v.env.gain.setTargetAtTime(0, t, 0.03);
      v.src.stop(t + 0.25);
    } catch (e) {}
    VX.emit('sint', null);
  }

  /* tocar({fonte, forma, dur, f0}): dur em segundos; sem dur toca até parar(), no máximo 25 s. */
  function tocar(o) {
    parar();
    const ctx = VX.som.ctx();
    if (!ctx) { VX.aviso('Este navegador não oferece áudio sintetizado.'); return null; }
    let v;
    try {
      v = montar(ctx, VX.som.saida(), o.fonte, o.forma, o.f0);
      v.ctx = ctx; v.fonte = o.fonte; v.dono = o.dono || null;
      const t = ctx.currentTime;
      v.env.gain.setValueAtTime(0, t);
      v.env.gain.linearRampToValueAtTime(1, t + 0.04);
      v.src.start(t);
    } catch (e) { return null; }
    voz = v;
    relogio = setTimeout(parar, (o.dur || 25) * 1000);
    VX.emit('sint', v);
    return v;
  }

  return {
    FONTES, FORMAS, montar, tocar, parar,
    forma(id, rampa) { if (voz) voz.forma(id, rampa); },
    ativo: () => voz
  };
})();
