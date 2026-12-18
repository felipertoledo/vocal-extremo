'use strict';
/* Áudio: contexto único, bipes de cronômetro e saída comum com limitador. */
VX.som = (function () {
  let ctx = null, mestre = null, analisador = null;

  function pegar() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      try { ctx = new AC(); } catch (e) { return null; }
      mestre = ctx.createGain();
      mestre.gain.value = 0.9;
      const lim = ctx.createDynamicsCompressor();
      lim.threshold.value = -12; lim.knee.value = 6; lim.ratio.value = 12; lim.attack.value = 0.003; lim.release.value = 0.2;
      analisador = ctx.createAnalyser();
      analisador.fftSize = 2048;
      analisador.smoothingTimeConstant = 0.75;
      mestre.connect(lim); lim.connect(analisador); analisador.connect(ctx.destination);
    }
    if (ctx.state === 'suspended') ctx.resume().catch(() => {});
    return ctx;
  }

  function bip(freq = 880, dur = 0.09, vol = 0.22, atraso = 0) {
    const c = pegar();
    if (!c) return;
    const t = c.currentTime + atraso, o = c.createOscillator(), g = c.createGain();
    o.type = 'sine'; o.frequency.value = freq;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(mestre);
    o.start(t); o.stop(t + dur + 0.03);
  }

  return {
    ctx: pegar,
    saida: () => (pegar(), mestre),
    analisador: () => (pegar(), analisador),
    bip,
    comeca: () => { bip(660, 0.08); bip(990, 0.13, 0.22, 0.1); },
    termina: () => { bip(990, 0.08); bip(660, 0.18, 0.22, 0.1); },
    tique: () => bip(1320, 0.03, 0.1),
    fim: () => { bip(660, 0.1); bip(880, 0.1, 0.22, 0.13); bip(1100, 0.26, 0.22, 0.26); }
  };
})();
