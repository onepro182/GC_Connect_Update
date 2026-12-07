// Calculs communs (serveur et navigateur): pays, TVA, totaux, timbre, montant en lettres.
(function (root, f) { if (typeof module === 'object' && module.exports) module.exports = f(); else root.GC = f(); })(typeof self !== 'undefined' ? self : this, function () {
  const r2 = (x) => Math.round((Number(x) + Number.EPSILON) * 100) / 100;
  // Taux de TVA: Algerie 19 / 9 / 0. Maroc: 20 / 10 / 0 (les taux de 7 % et 14 % ont disparu au 1er janvier 2026, CGI art. 99 edition 2026).
  const PAYS = {
    DZ: { nom: 'Algérie', devise: 'DZD', symbole: 'DA', unite: 'dinar', unites: 'dinars', cent: 'centime', cents: 'centimes', adj: 'algérien', adjs: 'algériens', tva: [19, 9, 0], tvaDef: 19, timbre: true,
      legaux: [['nif', 'NIF'], ['nis', 'NIS'], ['rc', 'RC'], ['ai', 'Article d\'imposition']], legauxTiers: [['nif', 'NIF'], ['nis', 'NIS'], ['rc', 'RC'], ['ai', 'AI']] },
    MA: { nom: 'Maroc', devise: 'MAD', symbole: 'DH', unite: 'dirham', unites: 'dirhams', cent: 'centime', cents: 'centimes', adj: '', adjs: '', tva: [20, 10, 0], tvaDef: 20, timbre: false,
      legaux: [['ice', 'ICE'], ['if_', 'IF'], ['rc', 'RC'], ['patente', 'Taxe professionnelle'], ['cnss', 'CNSS']], legauxTiers: [['ice', 'ICE'], ['if_', 'IF'], ['rc', 'RC']] }
  };
  function lineHT(l) { return r2((Number(l.qte) || 0) * (Number(l.pu) || 0) * (1 - (Number(l.remise_pct) || 0) / 100)); }
  // Droit de timbre (paiement en especes, Algerie): LF 2025 art. 46 (Code du timbre art. 100-I). Seuil 300 DA; 1 DA / 1,5 DA / 2 DA par tranche de 100 DA
  // selon le montant (jusqu'a 30 000 / 100 000 / au-dela), minimum 5 DA, sans plafond. Lecture courante: le taux de la tranche s'applique a toute la somme. A valider avec le comptable.
  function timbreDZ(ttc) {
    ttc = Number(ttc) || 0; if (ttc <= 300) return 0;
    const t = ttc <= 30000 ? 1 : ttc <= 100000 ? 1.5 : 2;
    return Math.max(5, r2(Math.ceil(ttc / 100) * t));
  }
  function docTotals(lignes, remiseGlobPct, opts) {
    opts = opts || {}; const rg = Math.min(100, Math.max(0, Number(remiseGlobPct) || 0));
    let ht = 0; const par = {};
    for (const l of lignes) { const h = lineHT(l); ht += h; const t = Number(l.tva) || 0; par[t] = par[t] || { base: 0, tva: 0 }; par[t].base += h; }
    ht = r2(ht); let tva = 0, htNet = 0;
    for (const t of Object.keys(par)) { par[t].base = r2(par[t].base * (1 - rg / 100)); par[t].tva = r2(par[t].base * Number(t) / 100); tva += par[t].tva; htNet += par[t].base; }
    htNet = r2(htNet); tva = r2(tva); const ttc = r2(htNet + tva);
    const timbre = opts.timbre ? timbreDZ(ttc) : 0;
    return { ht, remise: r2(ht - htNet), ht_net: htNet, par, tva, ttc, timbre, net: r2(ttc + timbre) };
  }
  const U = ['zéro', 'un', 'deux', 'trois', 'quatre', 'cinq', 'six', 'sept', 'huit', 'neuf', 'dix', 'onze', 'douze', 'treize', 'quatorze', 'quinze', 'seize', 'dix-sept', 'dix-huit', 'dix-neuf'];
  const D = ['', '', 'vingt', 'trente', 'quarante', 'cinquante', 'soixante'];
  function below100(n) {
    if (n < 20) return U[n];
    if (n < 70) { const d = Math.floor(n / 10), u = n % 10; return D[d] + (u === 1 ? ' et un' : u ? '-' + U[u] : ''); }
    if (n < 80) { const u = n - 60; return 'soixante' + (u === 11 ? ' et onze' : '-' + U[u]); }
    const u = n - 80; return 'quatre-vingt' + (u === 0 ? 's' : '-' + U[u]);
  }
  function below1000(n, fin) {
    const c = Math.floor(n / 100), r = n % 100; let s = '';
    if (c) s = (c === 1 ? 'cent' : U[c] + ' cent') + (r === 0 && c > 1 && fin ? 's' : '');
    if (r) s += (s ? ' ' : '') + below100(r).replace(/^quatre-vingts$/, (r === 80 && !fin) ? 'quatre-vingt' : 'quatre-vingts');
    if (r === 80 && !fin) s = s.replace(/quatre-vingts$/, 'quatre-vingt');
    return s;
  }
  function entierEnLettres(n) {
    n = Math.floor(n); if (n === 0) return 'zéro';
    const parts = []; const e = [[1e9, 'milliard'], [1e6, 'million']];
    for (const [v, nm] of e) { const q = Math.floor(n / v); if (q) { parts.push(below1000(q, false) + ' ' + nm + (q > 1 ? 's' : '')); n -= q * v; } }
    const m = Math.floor(n / 1000); if (m) { parts.push((m === 1 ? 'mille' : below1000(m, false) + ' mille')); n -= m * 1000; }
    if (n) parts.push(below1000(n, true));
    return parts.join(' ');
  }
  function enLettres(montant, pays) {
    const P = PAYS[pays] || PAYS.DZ; montant = r2(montant); const e = Math.floor(montant), c = Math.round((montant - e) * 100);
    const de = e >= 1e6 && e % 1e6 === 0 ? ' de' : '';
    let s = entierEnLettres(e) + de + ' ' + (e > 1 ? P.unites : P.unite) + (P.adj ? ' ' + (e > 1 ? P.adjs : P.adj) : '');
    if (c) s += ' et ' + entierEnLettres(c) + ' ' + (c > 1 ? P.cents : P.cent);
    return s.charAt(0).toUpperCase() + s.slice(1);
  }
  const fmt = (n) => { n = r2(n); const neg = n < 0; const [i, d] = Math.abs(n).toFixed(2).split('.'); return (neg ? '-' : '') + i.replace(/\B(?=(\d{3})+(?!\d))/g, ' ') + ',' + d; };
  return { r2, PAYS, lineHT, docTotals, timbreDZ, enLettres, fmt };
});
