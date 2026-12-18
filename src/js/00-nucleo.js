'use strict';
/* Núcleo: utilitários, eventos internos e armazenamento local. */
const VX = window.VX = {};

VX.$ = (s, r = document) => r.querySelector(s);
VX.$$ = (s, r = document) => Array.from(r.querySelectorAll(s));

VX.el = function (tag, attrs, ...filhos) {
  const e = document.createElement(tag);
  for (const k in (attrs || {})) {
    const v = attrs[k];
    if (v == null || v === false) continue;
    if (k === 'class') e.className = v;
    else if (k === 'text') e.textContent = v;
    else if (k.slice(0, 2) === 'on') e.addEventListener(k.slice(2), v);
    else e.setAttribute(k, v === true ? '' : v);
  }
  for (const f of filhos.flat()) if (f != null) e.append(f.nodeType ? f : document.createTextNode(String(f)));
  return e;
};

VX.svg = function (tag, attrs, ...filhos) {
  const e = document.createElementNS('http://www.w3.org/2000/svg', tag);
  for (const k in (attrs || {})) if (attrs[k] != null) e.setAttribute(k, attrs[k]);
  for (const f of filhos.flat()) if (f != null) e.append(f.nodeType ? f : document.createTextNode(String(f)));
  return e;
};

(function () {
  const ouvintes = {};
  VX.on = (ev, fn) => { (ouvintes[ev] = ouvintes[ev] || []).push(fn); };
  VX.emit = (ev, dado) => { (ouvintes[ev] || []).forEach(fn => { try { fn(dado); } catch (e) { console.error(e); } }); };
})();

VX.pad = n => String(n).padStart(2, '0');
VX.dia = (d = new Date()) => d.getFullYear() + '-' + VX.pad(d.getMonth() + 1) + '-' + VX.pad(d.getDate());
VX.diaMenos = n => { const d = new Date(); d.setDate(d.getDate() - n); return VX.dia(d); };
VX.dataBr = s => { const [a, m, d] = s.split('-'); return d + '/' + m + '/' + a.slice(2); };
VX.mmss = s => { s = Math.max(0, Math.ceil(s)); return Math.floor(s / 60) + ':' + VX.pad(s % 60); };
VX.seg1 = s => s.toFixed(1).replace('.', ',');
VX.clamp = (x, a, b) => Math.min(b, Math.max(a, x));
VX.lerp = (a, b, t) => a + (b - a) * t;
VX.reduzMovimento = () => window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

VX.aviso = (function () {
  let t = 0;
  return function (texto, ms = 3800) {
    const a = VX.$('#aviso');
    if (!a) return;
    a.textContent = texto;
    a.hidden = false;
    clearTimeout(t);
    t = setTimeout(() => { a.hidden = true; }, ms);
  };
})();

/* Grupo de botões de escolha única. itens: [{v, t}]. */
VX.seg = function (caixa, itens, atual, aoMudar) {
  caixa.textContent = '';
  itens.forEach(it => {
    caixa.append(VX.el('button', {
      type: 'button', 'data-v': it.v, 'aria-pressed': String(it.v === atual), text: it.t,
      onclick: () => {
        VX.$$('button', caixa).forEach(b => b.setAttribute('aria-pressed', String(b.dataset.v === String(it.v))));
        aoMudar(it.v);
      }
    }));
  });
};

/* Estado salvo no navegador. Tudo funciona em memória se o armazenamento falhar. */
VX.store = (function () {
  const CHAVE = 'vocal-extremo-v1';
  const vazio = () => ({ v: 1, feitas: {}, diario: {}, cfg: { voz: true, vel: 1, vozNome: '', inicio: '', fase: 1, sessao: 'A' } });
  let st = vazio(), soMemoria = false;
  try {
    const cru = localStorage.getItem(CHAVE);
    if (cru) {
      const o = JSON.parse(cru);
      if (o && o.v === 1) st = Object.assign(vazio(), o, { cfg: Object.assign(vazio().cfg, o.cfg || {}) });
    }
  } catch (e) { soMemoria = true; }

  function salvar() {
    try { localStorage.setItem(CHAVE, JSON.stringify(st)); } catch (e) { soMemoria = true; }
    VX.emit('estado', st);
  }
  return {
    get: () => st,
    soMemoria: () => soMemoria,
    feita(id, sim) { if (sim) st.feitas[id] = VX.dia(); else delete st.feitas[id]; salvar(); },
    hoje(mudanca) {
      const d = VX.dia();
      st.diario[d] = Object.assign({}, st.diario[d], mudanca);
      salvar();
      return st.diario[d];
    },
    somaTreino(id, minutos) {
      const d = VX.dia(), e = Object.assign({}, st.diario[d]);
      e.min = Math.round(((e.min || 0) + minutos) * 10) / 10;
      e.ses = (e.ses || []).concat(id);
      st.diario[d] = e;
      if (!st.cfg.inicio) st.cfg.inicio = d;
      salvar();
    },
    cfg(mudanca) { Object.assign(st.cfg, mudanca); salvar(); },
    exportar: () => JSON.stringify(st, null, 1),
    importar(texto) {
      const o = JSON.parse(texto);
      if (!o || o.v !== 1 || typeof o.diario !== 'object') throw new Error('formato');
      Object.assign(st.feitas, o.feitas || {});
      for (const d in o.diario) st.diario[d] = Object.assign({}, st.diario[d], o.diario[d]);
      if (o.cfg && o.cfg.inicio && (!st.cfg.inicio || o.cfg.inicio < st.cfg.inicio)) st.cfg.inicio = o.cfg.inicio;
      salvar();
    },
    apagar() { st = vazio(); salvar(); }
  };
})();

/* Semana do plano (1 a 12) a partir da data do primeiro treino. */
VX.semana = function () {
  const ini = VX.store.get().cfg.inicio;
  if (!ini) return 0;
  const dias = Math.floor((new Date(VX.dia()) - new Date(ini)) / 864e5);
  return Math.max(1, Math.floor(dias / 7) + 1);
};
VX.faseDaSemana = s => s <= 2 ? 1 : s <= 5 ? 2 : s <= 8 ? 3 : 4;
