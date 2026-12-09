/* GC CONNECT - essai en ligne. Execute le VRAI code serveur dans le navigateur (SQLite via sql.js), donnees fictives.
   Rien n'est envoye a un serveur: les donnees restent dans ce navigateur. */
(function () {
  'use strict';
  const LS = window.localStorage;
  // ---------- Buffer / process minimal ----------
  const hex = (u) => Array.from(u, (b) => b.toString(16).padStart(2, '0')).join('');
  class Buf extends Uint8Array {
    static from(v, enc) {
      if (typeof v === 'string') {
        if (enc === 'hex') { const a = new Buf(v.length / 2); for (let i = 0; i < a.length; i++) a[i] = parseInt(v.substr(i * 2, 2), 16); return a; }
        if (enc === 'base64') { const b = atob(v), a = new Buf(b.length); for (let i = 0; i < b.length; i++) a[i] = b.charCodeAt(i); return a; }
        if (enc === 'latin1' || enc === 'binary') { const a = new Buf(v.length); for (let i = 0; i < v.length; i++) a[i] = v.charCodeAt(i) & 255; return a; }
        const u = new TextEncoder().encode(v); const a = new Buf(u.length); a.set(u); return a;
      }
      const a = new Buf(v.length); a.set(v); return a;
    }
    static concat(l) { const n = l.reduce((s, x) => s + x.length, 0), a = new Buf(n); let o = 0; l.forEach((x) => { a.set(x, o); o += x.length; }); return a; }
    toString(enc) { if (enc === 'base64') { let t = ''; for (let i = 0; i < this.length; i += 8192) t += String.fromCharCode.apply(null, this.subarray(i, i + 8192)); return btoa(t); } if (enc === 'hex') return hex(this); if (enc === 'latin1') return String.fromCharCode(...this); return new TextDecoder().decode(this); }
  }
  window.Buffer = Buf; window.global = window; window.process = { env: {}, platform: 'browser', on() {}, argv: [] };
  // ---------- crypto de demonstration (NON securise, usage demo uniquement) ----------
  const h32 = (s) => { let h = 2166136261 >>> 0; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; } return h; };
  const fakeHash = (s, n) => { const a = new Buf(n); let h = h32(s); for (let i = 0; i < n; i++) { h = (Math.imul(h, 1103515245) + 12345 + i) >>> 0; a[i] = h >>> 24; } return a; };
  // SHA-256 reel (implementation compacte) : le hash de demonstration ne doit servir que pour scrypt.
  const sha256hex = (ascii) => {
    const rr = (v, a) => (v >>> a) | (v << (32 - a));
    const K = [0x428a2f98,0x71374491,0xb5c0fbcf,0xe9b5dba5,0x3956c25b,0x59f111f1,0x923f82a4,0xab1c5ed5,0xd807aa98,0x12835b01,0x243185be,0x550c7dc3,0x72be5d74,0x80deb1fe,0x9bdc06a7,0xc19bf174,0xe49b69c1,0xefbe4786,0x0fc19dc6,0x240ca1cc,0x2de92c6f,0x4a7484aa,0x5cb0a9dc,0x76f988da,0x983e5152,0xa831c66d,0xb00327c8,0xbf597fc7,0xc6e00bf3,0xd5a79147,0x06ca6351,0x14292967,0x27b70a85,0x2e1b2138,0x4d2c6dfc,0x53380d13,0x650a7354,0x766a0abb,0x81c2c92e,0x92722c85,0xa2bfe8a1,0xa81a664b,0xc24b8b70,0xc76c51a3,0xd192e819,0xd6990624,0xf40e3585,0x106aa070,0x19a4c116,0x1e376c08,0x2748774c,0x34b0bcb5,0x391c0cb3,0x4ed8aa4a,0x5b9cca4f,0x682e6ff3,0x748f82ee,0x78a5636f,0x84c87814,0x8cc70208,0x90befffa,0xa4506ceb,0xbef9a3f7,0xc67178f2];
    let h0 = 0x6a09e667, h1 = 0xbb67ae85, h2 = 0x3c6ef372, h3 = 0xa54ff53a, h4 = 0x510e527f, h5 = 0x9b05688c, h6 = 0x1f83d9ab, h7 = 0x5be0cd19;
    const bytes = new TextEncoder().encode(ascii); const l = bytes.length;
    const padded = new Uint8Array((((l + 8) >> 6) + 1) << 6); padded.set(bytes); padded[l] = 0x80;
    const dv = new DataView(padded.buffer); dv.setUint32(padded.length - 4, l * 8, false);
    const w = new Int32Array(64);
    for (let j = 0; j < padded.length; j += 64) {
      for (let i = 0; i < 16; i++) w[i] = dv.getInt32(j + i * 4, false);
      for (let i = 16; i < 64; i++) { const s0 = rr(w[i-15],7)^rr(w[i-15],18)^(w[i-15]>>>3), s1 = rr(w[i-2],17)^rr(w[i-2],19)^(w[i-2]>>>10); w[i] = (w[i-16]+s0+w[i-7]+s1)|0; }
      let a=h0,b=h1,c=h2,d=h3,e=h4,f=h5,g=h6,h=h7;
      for (let i = 0; i < 64; i++) {
        const s1 = rr(e,6)^rr(e,11)^rr(e,25), ch = (e&f)^(~e&g), t1 = (h+s1+ch+K[i]+w[i])|0, s0 = rr(a,2)^rr(a,13)^rr(a,22), mj = (a&b)^(a&c)^(b&c), t2 = (s0+mj)|0;
        h=g; g=f; f=e; e=(d+t1)|0; d=c; c=b; b=a; a=(t1+t2)|0;
      }
      h0=(h0+a)|0; h1=(h1+b)|0; h2=(h2+c)|0; h3=(h3+d)|0; h4=(h4+e)|0; h5=(h5+f)|0; h6=(h6+g)|0; h7=(h7+h)|0;
    }
    return [h0,h1,h2,h3,h4,h5,h6,h7].map((x) => (x >>> 0).toString(16).padStart(8, '0')).join('');
  };
  const crypto = {
    randomBytes: (n) => { const a = new Buf(n); window.crypto.getRandomValues(a); return a; },
    scryptSync: (pw, salt, n) => fakeHash(String(pw) + hex(salt), n),
    timingSafeEqual: (a, b) => a.length === b.length && a.every((x, i) => x === b[i]),
    createHash: () => { let acc = ''; return { update(t) { acc += t; return this; }, digest() { return sha256hex(acc); } }; },
  };
  // ---------- SQLite (sql.js) derriere l'interface node:sqlite ----------
  let SQL = null, DBI = null;
  const fix = (p) => p.map((v) => (v === undefined ? null : typeof v === 'boolean' ? +v : v));
  class DatabaseSync {
    constructor() { const s = LS.gcDemoDB; this.d = new SQL.Database(s ? Uint8Array.from(atob(s), (c) => c.charCodeAt(0)) : undefined); this.fresh = !s; DBI = this; }
    exec(sql) { this.d.run(sql); }
    prepare(sql) {
      const d = this.d;
      const rows = (p) => { const s = d.prepare(sql); const out = []; try { s.bind(fix(p)); while (s.step()) out.push(s.getAsObject()); } finally { s.free(); } return out; };
      return { all: (...p) => rows(p), get: (...p) => rows(p)[0], run: (...p) => { d.run(sql, fix(p)); return { changes: d.getRowsModified(), lastInsertRowid: d.exec('select last_insert_rowid()')[0].values[0][0] }; } };
    }
    save() { try { const u = this.d.export(); let s = ''; for (let i = 0; i < u.length; i += 8192) s += String.fromCharCode.apply(null, u.subarray(i, i + 8192)); LS.gcDemoDB = btoa(s); } catch (e) { console.warn('sauvegarde', e); } }
  }
  // ---------- registre de modules ----------
  const MODS = {}, CACHE = {}; let HANDLER = null;
  const NODE = {
    'node:sqlite': { DatabaseSync }, 'node:crypto': crypto,
    'node:fs': { mkdirSync() {}, readFileSync() { throw new Error('absent'); }, existsSync: () => false, unlinkSync() {} },
    'node:path': { join: (...a) => a.join('/'), normalize: (x) => x, extname: (x) => (/\.[^.\/]*$/.exec(x) || [''])[0], sep: '/' },
    'node:http': { createServer(h) { HANDLER = h; return { listen() {}, once() {}, on() {}, address: () => ({ port: 0 }) }; } },
    'node:zlib': {}, 'node:child_process': {},
  };
  function req(n) {
    if (n.startsWith('node:')) return NODE[n];
    n = n.replace(/\.js$/, ''); if (CACHE[n]) return CACHE[n].exports;
    const m = { exports: {} }; CACHE[n] = m; MODS[n].call(m.exports, m, m.exports, req, '', ''); return m.exports;
  }
  window.__gcDef = (n, f) => { MODS[n] = f; };
  let jar = sessionStorage.gcSid || '';
  async function call(method, url, bodyStr) {
    const u = new URL(url, location.href);
    return new Promise((resolve) => {
      const rq = { method, url: u.pathname + u.search, headers: { host: location.host, 'x-gc': '1', cookie: jar ? 'gc_s=' + jar : '' }, socket: { remoteAddress: 'demo' },
        on(ev, cb) { if (ev === 'data' && bodyStr) setTimeout(() => cb(Buf.from(bodyStr)), 0); if (ev === 'end') setTimeout(cb, 2); }, destroy() {} };
      const rs = { h: {}, code: 200, writeHead(c, h) { this.code = c; this.h = h || {}; }, end(d) { finish(this, d); }, setHeader() {} };
      const finish = (r, d) => {
        const sc = r.h['set-cookie']; if (sc) { const m = /gc_s=([A-Za-z0-9]*)/.exec(sc); jar = m ? m[1] : ''; sessionStorage.gcSid = jar; }
        if (method !== 'GET' && DBI) DBI.save();
        resolve({ code: r.code, headers: r.h, data: d });
      };
      Promise.resolve(HANDLER(rq, rs)).catch((e) => finish({ code: 500, h: {} }, JSON.stringify({ erreur: String(e && e.message || e) })));
    });
  }
  const toResponse = (r) => new Response(r.data, { status: r.code, headers: { 'Content-Type': String(r.headers['content-type'] || 'application/json') } });
  const realFetch = window.fetch.bind(window);
  if (LS.gcDemoVer !== '2') { delete LS.gcDemoDB; LS.gcDemoVer = '2'; }
  const q = new URLSearchParams(location.search); if (q.get('pays') === 'MA' || q.get('pays') === 'DZ') { LS.gcPays = q.get('pays'); delete LS.gcDemoDB; sessionStorage.removeItem('gcSid'); jar = ''; history.replaceState(null, '', location.pathname); }
  async function boot() {
    SQL = await window.initSqlJs({ locateFile: (f) => './' + f });
    window.__GC_WEB = true; window.process.env.GC_PAYS = LS.gcPays || 'DZ'; window.process.env.GC_NOLIC = '1'; window.process.env.GC_DEMO_PASS = 'admin';
    req('./server');
    if (DBI.fresh) { req('./demo').setup(); DBI.save(); }
    return true;
  }
  const ready = boot();
  const addReset = () => { const b = document.createElement('button'); b.textContent = 'Réinitialiser la démo'; b.title = 'Remet les données fictives de départ'; b.style.cssText = 'position:fixed;right:12px;bottom:46px;z-index:99;font:12px system-ui;padding:5px 10px;border:1px solid #9aa7b8;border-radius:8px;background:#fff;color:#33465c;cursor:pointer;opacity:.85'; b.onclick = () => { delete LS.gcDemoDB; sessionStorage.removeItem('gcSid'); location.reload(); }; document.body.appendChild(b); };
  if (document.body) addReset(); else document.addEventListener('DOMContentLoaded', addReset);
  window.fetch = async function (input, init) {
    const url = typeof input === 'string' ? input : input.url;
    if (!/^\/(api|auth)\//.test(url)) return realFetch(input, init);
    await ready;
    if (/^\/api\/(maj|redemarrer)/.test(url)) return new Response(JSON.stringify({ erreur: 'Non disponible dans la démonstration en ligne.' }), { status: 400, headers: { 'Content-Type': 'application/json' } });
    if (url.startsWith('/api/sauvegarde')) return new Response(JSON.stringify({ erreur: 'Non disponible dans la démonstration en ligne.' }), { status: 400, headers: { 'Content-Type': 'application/json' } });
    const r = await call((init && init.method) || 'GET', url, init && init.body);
    return toResponse(r);
  };
})();
__gcDef("./server",function(module,exports,require,__dirname,__filename){// GC_Connect: serveur HTTP local (Node 22, sans dependance). Interface dans public/, donnees dans GC_DATA (gc.db).
const http = require('node:http'), fs = require('node:fs'), path = require('node:path'), crypto = require('node:crypto');
const db = require('./db'), auth = require('./auth'), core = require('./core'), upd = require('./update'), lic = require('./licence');
const G = require('./public/calc.js');
const VERSION = require('./package.json').version;
const { getParam, setParam, log, tx } = db;
const PUB = path.join(__dirname, 'public');
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css', '.png': 'image/png', '.svg': 'image/svg+xml', '.ico': 'image/x-icon', '.json': 'application/json' };
const COOKIE = 'gc_s';
// Droits par role: [lecture, ecriture] par module
const ROLES = {
  admin: { all: 2 },
  gestionnaire: { tiers: 2, articles: 2, stock: 2, ventes: 2, achats: 2, paiements: 2, rapports: 1, params: 1 },
  commercial: { tiers: 2, articles: 1, stock: 1, ventes: 2, paiements: 2, rapports: 1 },
  magasinier: { tiers: 1, articles: 2, stock: 2, ventes: 1, achats: 2 },
  lecture: { tiers: 1, articles: 1, stock: 1, ventes: 1, achats: 1, paiements: 1, rapports: 1 }
};
const can = (u, mod, write) => { const r = ROLES[u.role] || {}; const lvl = r.all || r[mod] || 0; return write ? lvl >= 2 : lvl >= 1; };
const modOfType = (t) => (core.TYPES[t] && core.TYPES[t].sens === 'achat' ? 'achats' : 'ventes');
const send = (res, code, obj, headers) => { const b = Buffer.from(JSON.stringify(obj)); res.writeHead(code, Object.assign({ 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' }, headers || {})); res.end(b); };
const cookies = (req) => Object.fromEntries(String(req.headers.cookie || '').split(';').map((c) => c.trim().split('=')).filter((c) => c[0]).map(([k, ...v]) => [k, decodeURIComponent(v.join('='))]));
function readBody(req, max) { return new Promise((ok, ko) => { const ch = []; let n = 0; req.on('data', (c) => { n += c.length; if (n > (max || 6e6)) { ko(core.err('Corps trop volumineux.', 413)); req.destroy(); } else ch.push(c); }); req.on('end', () => ok(Buffer.concat(ch))); req.on('error', ko); }); }
const SECURITY = { 'x-content-type-options': 'nosniff', 'x-frame-options': 'DENY', 'referrer-policy': 'no-referrer',
  'content-security-policy': "default-src 'self'; img-src 'self' data: blob:; style-src 'self' 'unsafe-inline'; script-src 'self' 'unsafe-inline'; connect-src 'self'; frame-src 'self' blob: about:; object-src 'none'; base-uri 'none'; form-action 'self'" };

function publicParams() {
  const s = getParam('societe', {}); return { pays: core.pays(), societe: s, theme: getParam('theme', 'societe'), timbre_actif: getParam('timbre_actif', true), stock_negatif: getParam('stock_negatif', false), delai_echeance: getParam('delai_echeance', 30),
    pied: getParam('pied', ''), conditions: getParam('conditions', ''), prefs: getParam('prefs', {}) };
}
const routes = [];
const R = (method, pat, mod, write, fn) => routes.push({ method, re: new RegExp('^' + pat.replace(/:(\w+)/g, '(?<$1>[^/]+)') + '$'), mod, write, fn });
const ID = (c) => { const n = +c.p.id; if (!Number.isInteger(n) || n <= 0) throw core.err('Identifiant invalide.'); return n; };

R('GET', '/api/etat', null, false, () => ({ licence: lic.statut(), version: VERSION, besoin_config: db.prepare('SELECT COUNT(*) n FROM users').get().n === 0, pays: core.pays(), nom: (getParam('societe', {}) || {}).nom || '' }));
R('GET', '/api/me', 'any', false, (c) => ({ user: { login: c.u.login, nom: c.u.nom, role: c.u.role, droits: ROLES[c.u.role] }, params: publicParams(), version: VERSION }));
R('POST', '/api/licence/activer', null, false, (c) => ({ licence: lic.activer(c.b && c.b.cle) }));
R('GET', '/api/params', 'any', false, () => publicParams());
R('PUT', '/api/params', 'params', true, (c) => {
  const b = c.b || {}; const S = b.societe || {}; const cur = getParam('societe', {}); const next = { ...cur };
  for (const k of ['nom', 'forme', 'adresse', 'ville', 'tel', 'email', 'site', 'rc', 'nif', 'nis', 'ai', 'ice', 'if_', 'patente', 'cnss', 'rib', 'banque', 'capital', 'mentions']) if (S[k] !== undefined) next[k] = String(S[k]).trim().slice(0, k === 'mentions' ? 600 : 200);
  if (S.logo !== undefined) { if (S.logo && (!/^data:image\/(png|jpeg|svg\+xml);base64,/.test(S.logo) || S.logo.length > 400000)) throw core.err('Logo invalide (PNG/JPG/SVG, 300 Ko max).'); next.logo = S.logo; }
  if (!String(next.nom || '').trim()) throw core.err('Le nom de la société est obligatoire.');
  setParam('societe', next);
  if (b.pays !== undefined) { if (!G.PAYS[b.pays]) throw core.err('Pays invalide.'); if (b.pays !== core.pays() && db.prepare('SELECT 1 FROM docs WHERE statut<>\'brouillon\'').get()) throw core.err('Le pays ne peut plus être changé après la première facture validée.'); setParam('pays', pays); }
  for (const k of ['timbre_actif', 'stock_negatif']) if (b[k] !== undefined) setParam(k, !!b[k]);
  if (b.delai_echeance !== undefined) setParam('delai_echeance', Math.min(365, Math.max(0, Math.floor(+b.delai_echeance || 0))));
  for (const k of ['pied', 'conditions']) if (b[k] !== undefined) setParam(k, String(b[k]).slice(0, 600));
  if (b.theme !== undefined && ['societe', 'nuit', 'emeraude'].includes(b.theme)) setParam('theme', b.theme);
  log(c.u.login, 'params', 'modification'); return publicParams();
});
R('PUT', '/api/prefs', 'any', false, (c) => { const p = getParam('prefs', {}); const t = c.b && c.b.theme; if (['societe', 'nuit', 'emeraude'].includes(t)) { p[c.u.login] = { theme: t }; setParam('prefs', p); } return { ok: 1 }; });
R('GET', '/api/dashboard', 'any', false, () => core.dashboard());
// Tiers
R('GET', '/api/tiers', 'tiers', false, (c) => core.tiersList(c.q));
R('POST', '/api/tiers', 'tiers', true, (c) => ({ id: core.tiersSave(c.b, null, c.u.login) }));
R('GET', '/api/tiers/:id', 'tiers', false, (c) => { const t = core.tiersGet(ID(c)); if (!t) throw core.err('Introuvable.', 404); return t; });
R('PUT', '/api/tiers/:id', 'tiers', true, (c) => ({ id: core.tiersSave(c.b, ID(c), c.u.login) }));
R('DELETE', '/api/tiers/:id', 'tiers', true, (c) => { core.tiersDelete(ID(c), c.u.login); return { ok: 1 }; });
R('GET', '/api/tiers/:id/releve', 'tiers', false, (c) => core.releve(ID(c)));
// Articles et stock
R('GET', '/api/articles', 'articles', false, (c) => core.articleList(c.q));
R('GET', '/api/categories', 'articles', false, () => db.prepare('SELECT * FROM categories ORDER BY nom COLLATE NOCASE').all());
R('POST', '/api/articles', 'articles', true, (c) => ({ id: core.articleSave(c.b, null, c.u.login) }));
R('PUT', '/api/articles/:id', 'articles', true, (c) => ({ id: core.articleSave(c.b, ID(c), c.u.login) }));
R('DELETE', '/api/articles/:id', 'articles', true, (c) => { core.articleDelete(ID(c), c.u.login); return { ok: 1 }; });
R('GET', '/api/articles/:id/mouvements', 'stock', false, (c) => core.mouvements(ID(c)));
R('POST', '/api/stock/ajustement', 'stock', true, (c) => { core.stockAjust(c.b, c.u.login); return { ok: 1 }; });
R('GET', '/api/depots', 'stock', false, () => core.depotsList());
R('POST', '/api/depots', 'stock', true, (c) => ({ id: core.depotSave(c.b, null, c.u.login) }));
R('PUT', '/api/depots/:id', 'stock', true, (c) => ({ id: core.depotSave(c.b, ID(c), c.u.login) }));
R('GET', '/api/stock/depots', 'stock', false, () => core.stockDepots());
R('POST', '/api/stock/transfert', 'stock', true, (c) => { core.stockTransfert(c.b, c.u.login); return { ok: 1 }; });
R('GET', '/api/cheques/modeles', 'paiements', false, () => core.chequeModeles());
R('PUT', '/api/cheques/modeles', 'paiements', true, (c) => core.chequeModelesSave(c.b));
// Documents
const needType = (c, write) => { const t = c.q.type || (c.b && c.b.type); if (t) { const m = modOfType(t); if (!can(c.u, m, write)) throw core.err('Droits insuffisants.', 403); } else if (!can(c.u, 'ventes', false) && !can(c.u, 'achats', false)) throw core.err('Droits insuffisants.', 403); };
R('GET', '/api/docs', 'any', false, (c) => { if (c.q.type) needType(c, false); else if (c.q.sens === 'achat') { if (!can(c.u, 'achats')) throw core.err('Droits insuffisants.', 403); } else if (c.q.sens === 'vente') { if (!can(c.u, 'ventes')) throw core.err('Droits insuffisants.', 403); } else if (!can(c.u, 'ventes') || !can(c.u, 'achats')) throw core.err('Droits insuffisants.', 403); return core.docList(c.q); });
R('POST', '/api/docs', 'any', false, (c) => { needType(c, true); return { id: core.docSave(c.b, null, c.u.login) }; });
const docMod = (c, write) => { const d = db.prepare('SELECT type FROM docs WHERE id=?').get(ID(c)); if (!d) throw core.err('Document introuvable.', 404); if (!can(c.u, modOfType(d.type), write)) throw core.err('Droits insuffisants.', 403); return d; };
R('GET', '/api/docs/:id', 'any', false, (c) => { docMod(c, false); return core.docGet(ID(c)); });
R('PUT', '/api/docs/:id', 'any', false, (c) => { docMod(c, true); return { id: core.docSave(c.b, ID(c), c.u.login) }; });
R('DELETE', '/api/docs/:id', 'any', false, (c) => { docMod(c, true); core.docSupprimer(ID(c), c.u.login); return { ok: 1 }; });
R('POST', '/api/docs/:id/valider', 'any', false, (c) => { docMod(c, true); return { numero: core.docValider(ID(c), c.u.login) }; });
R('POST', '/api/docs/:id/statut', 'any', false, (c) => { docMod(c, true); core.docStatut(ID(c), String(c.b.statut), c.u.login); return { ok: 1 }; });
R('POST', '/api/docs/:id/dupliquer', 'any', false, (c) => { const d = docMod(c, true); return { id: core.docDupliquer(ID(c), c.u.login) }; });
R('POST', '/api/docs/:id/convertir', 'any', false, (c) => { const d = docMod(c, true); const vers = String(c.b.vers); if (core.TYPES[vers] && !can(c.u, modOfType(vers), true)) throw core.err('Droits insuffisants.', 403); return { id: core.docConvertir(ID(c), vers, c.u.login, undefined, c.b.quantites) }; });
R('POST', '/api/docs/:id/paiements', 'paiements', true, (c) => { docMod(c, true); return { id: core.paiementAdd(ID(c), c.b, c.u.login) }; });
R('GET', '/api/paiements', 'paiements', false, (c) => core.paiementsList(c.q));
R('POST', '/api/paiements', 'paiements', true, (c) => { core.paiementAvance(c.b, c.u.login); return { ok: 1 }; });
R('DELETE', '/api/paiements/:id', 'params', true, (c) => { core.paiementDelete(ID(c), c.u.login); return { ok: 1 }; });
// Rapports
R('GET', '/api/rapports/ventes', 'rapports', false, (c) => core.rapVentes(c.q.annee));
R('GET', '/api/rapports/tva', 'rapports', false, (c) => core.rapTva(c.q.from, c.q.to));
R('GET', '/api/rapports/creances', 'rapports', false, () => core.rapCreances());
R('GET', '/api/rapports/top', 'rapports', false, (c) => core.rapTop(c.q.from, c.q.to));
R('GET', '/api/rapports/stock', 'rapports', false, () => core.rapStock());
R('GET', '/api/rapports/marges', 'rapports', false, (c) => core.rapMarges(c.q.from, c.q.to));
R('GET', '/api/rapports/journal', 'rapports', false, (c) => core.rapJournal(c.q.from, c.q.to));
R('GET', '/api/relances', 'paiements', false, (c) => core.relancesList(c.q.tiers));
R('POST', '/api/relances', 'paiements', true, (c) => core.relanceAdd(c.b || {}, c.u.login));
R('GET', '/api/rapports/timbre', 'rapports', false, (c) => core.rapTimbre(c.q.from, c.q.to));
// Utilisateurs et journal
R('GET', '/api/users', 'params', true, () => db.prepare('SELECT id,login,nom,role,actif,cree FROM users ORDER BY login').all());
R('POST', '/api/users', 'params', true, (c) => {
  const b = c.b; const login = String(b.login || '').trim(); if (!/^[A-Za-z0-9._-]{3,30}$/.test(login)) throw core.err('Identifiant: 3 à 30 caractères (lettres, chiffres, . _ -).');
  if (!ROLES[b.role]) throw core.err('Rôle invalide.'); const pe = auth.checkPasswordPolicy(b.password); if (pe) throw core.err(pe);
  if (db.prepare('SELECT 1 FROM users WHERE login=?').get(login)) throw core.err('Cet identifiant existe déjà.');
  const id = Number(db.prepare('INSERT INTO users(login,nom,role,pass_hash) VALUES(?,?,?,?)').run(login, String(b.nom || login).trim().slice(0, 80), b.role, auth.hashPassword(b.password)).lastInsertRowid); log(c.u.login, 'user.ajout', login); return { id };
});
R('PUT', '/api/users/:id', 'params', true, (c) => {
  const id = ID(c), b = c.b; const u = db.prepare('SELECT * FROM users WHERE id=?').get(id); if (!u) throw core.err('Introuvable.', 404);
  const role = b.role || u.role; if (!ROLES[role]) throw core.err('Rôle invalide.'); const actif = b.actif === 0 || b.actif === false ? 0 : 1;
  if ((u.role === 'admin') && (role !== 'admin' || !actif) && db.prepare("SELECT COUNT(*) n FROM users WHERE role='admin' AND actif=1 AND id<>?").get(id).n === 0) throw core.err('Il faut garder au moins un administrateur actif.');
  db.prepare('UPDATE users SET nom=?, role=?, actif=? WHERE id=?').run(String(b.nom || u.nom).trim().slice(0, 80), role, actif, id);
  if (b.password) { const pe = auth.checkPasswordPolicy(b.password); if (pe) throw core.err(pe); db.prepare('UPDATE users SET pass_hash=? WHERE id=?').run(auth.hashPassword(b.password), id); auth.destroyUserSessions(id); }
  if (!actif) auth.destroyUserSessions(id); log(c.u.login, 'user.modif', u.login); return { ok: 1 };
});
R('GET', '/api/journal', 'params', true, (c) => { const q = String((c.q && c.q.q) || '').trim(); const u = String((c.q && c.q.u) || '').trim(); const w = ['1=1'], a = []; if (q) { w.push('(action LIKE ? OR detail LIKE ?)'); a.push('%' + q + '%', '%' + q + '%'); } if (u) { w.push('user_login=?'); a.push(u); } return db.prepare('SELECT * FROM journal WHERE ' + w.join(' AND ') + ' ORDER BY id DESC LIMIT 500').all(...a); });
R('POST', '/api/caisse/vente', 'ventes', true, (c) => { if (!can(c.u, 'paiements', true)) throw core.err('Droits insuffisants.', 403); return core.caisseVente(c.b, c.u.login); });
R('GET', '/api/caisse/jour', 'ventes', false, (c) => core.caisseJour(c.q.date));
R('GET', '/api/roles', 'params', false, () => ROLES);
R('POST', '/api/mot-de-passe', 'any', false, (c) => {
  const u = db.prepare('SELECT * FROM users WHERE id=?').get(c.u.id); if (!auth.verifyPassword(String(c.b.ancien || ''), u.pass_hash)) throw core.err('Mot de passe actuel incorrect.');
  const pe = auth.checkPasswordPolicy(c.b.nouveau); if (pe) throw core.err(pe); db.prepare('UPDATE users SET pass_hash=? WHERE id=?').run(auth.hashPassword(c.b.nouveau), u.id); log(u.login, 'mdp', 'changé'); return { ok: 1 };
});
// Mise a jour et sauvegarde
R('GET', '/api/maj', 'params', true, async () => upd.check());
R('POST', '/api/maj', 'params', true, async (c) => { const r = await upd.apply(); log(c.u.login, 'maj', r.version); return { ...r, redemarrage: typeof global.GC_RESTART === 'function' }; });
R('POST', '/api/redemarrer', 'params', true, () => { if (typeof global.GC_RESTART === 'function') setTimeout(global.GC_RESTART, 300); return { ok: 1 }; });
// Demo (donnees fictives): chargee ou videe depuis les Parametres (zone discrete)
R('POST', '/api/demo/charger', 'params', true, (c) => { if (db.prepare('SELECT COUNT(*) n FROM docs').get().n) throw core.err('Des documents existent déjà: la démo ne peut se charger que sur une base vide.'); require('./demo').load(c.u.login); return { ok: 1 }; });
R('POST', '/api/demo/vider', 'params', true, (c) => {
  if (String(c.b.confirmation || '') !== 'VIDER') throw core.err('Confirmation manquante.');
  tx(() => { for (const t of ['paiements', 'mouvements', 'lignes', 'docs', 'articles', 'categories', 'tiers', 'compteurs']) db.exec('DELETE FROM ' + t); }); log(c.u.login, 'demo.vider', 'toutes les données commerciales'); return { ok: 1 };
});

async function handleApi(req, res, url) {
  const q = Object.fromEntries(url.searchParams); const method = req.method; let route, params;
  for (const r of routes) { if (r.method !== method) continue; const m = r.re.exec(url.pathname); if (m) { route = r; params = m.groups || {}; break; } }
  if (!route) return send(res, 404, { erreur: 'Introuvable.' });
  if (url.pathname !== '/api/etat' && url.pathname !== '/api/licence/activer' && lic.statut().bloque) return send(res, 402, { erreur: 'Essai terminé ou licence expirée. Saisissez une clé de licence.', licence: 1 });
  const ck = cookies(req)[COOKIE]; const u = auth.userFromToken(ck);
  if (route.mod && !u) return send(res, 401, { erreur: 'Session expirée.' });
  if (method !== 'GET' && req.headers['x-gc'] !== '1') return send(res, 403, { erreur: 'Requête refusée.' });
  if (route.mod && route.mod !== 'any' && !can(u, route.mod, route.write)) return send(res, 403, { erreur: 'Droits insuffisants.' });
  let b = null; if (method === 'POST' || method === 'PUT') { const raw = await readBody(req); try { b = raw.length ? JSON.parse(raw) : {}; } catch { throw core.err('JSON invalide.'); } }
  const out = await route.fn({ u, q, b, p: params, req });
  send(res, 200, out === undefined ? { ok: 1 } : out);
}
async function handleAuth(req, res, url) {
  if (req.method !== 'POST' || req.headers['x-gc'] !== '1') return send(res, 403, { erreur: 'Requête refusée.' });
  const b = JSON.parse((await readBody(req, 2e5)).toString() || '{}');
  const ip = req.socket.remoteAddress || '';
  if (url.pathname === '/auth/config') {
    if (db.prepare('SELECT COUNT(*) n FROM users').get().n) return send(res, 403, { erreur: 'Déjà configuré.' });
    const nom = String(b.societe || '').trim(); const pays = G.PAYS[b.pays] ? b.pays : 'DZ';
    if (!/^[A-Za-z0-9._-]{3,30}$/.test(String(b.login || ''))) throw core.err('Identifiant: 3 à 30 caractères (lettres, chiffres, . _ -).');
    const pe = auth.checkPasswordPolicy(b.password); if (pe) throw core.err(pe);
    const id = tx(() => { setParam('pays', pays); setParam('societe', { nom: nom.slice(0, 120) }); setParam('timbre_actif', true); return Number(db.prepare("INSERT INTO users(login,nom,role,pass_hash) VALUES(?,?,'admin',?)").run(b.login.trim(), String(b.nom || b.login).trim().slice(0, 80), auth.hashPassword(b.password)).lastInsertRowid); });
    if (b.demo) { tx(() => { const dm = require('./demo'); if (!(getParam('societe', {}) || {}).nom) dm.societe(core.pays()); dm.load(b.login.trim()); }); }
    log(b.login, 'config', 'premier lancement');
    const tok = auth.createSession(id); return send(res, 200, { ok: 1 }, { 'set-cookie': `${COOKIE}=${tok}; Path=/; HttpOnly; SameSite=Strict; Max-Age=${auth.SESSION_MS / 1000}` });
  }
  if (url.pathname === '/auth/login') {
    const key = ip + '|' + String(b.login || '').toLowerCase(); if (auth.locked(key)) return send(res, 429, { erreur: 'Trop d\'essais. Patientez quelques minutes.' });
    const u = db.prepare('SELECT * FROM users WHERE login=? AND actif=1').get(String(b.login || ''));
    if (!u || !auth.verifyPassword(String(b.password || ''), u.pass_hash)) { auth.fail(key); log(String(b.login || '').slice(0, 40), 'login.echec', ''); return send(res, 401, { erreur: 'Identifiant ou mot de passe incorrect.' }); }
    auth.clearFails(key); log(u.login, 'login', ''); const tok = auth.createSession(u.id);
    return send(res, 200, { ok: 1 }, { 'set-cookie': `${COOKIE}=${tok}; Path=/; HttpOnly; SameSite=Strict; Max-Age=${auth.SESSION_MS / 1000}` });
  }
  if (url.pathname === '/auth/logout') { auth.destroySession(cookies(req)[COOKIE]); return send(res, 200, { ok: 1 }, { 'set-cookie': `${COOKIE}=; Path=/; HttpOnly; SameSite=Strict; Max-Age=0` }); }
  return send(res, 404, { erreur: 'Introuvable.' });
}
function serveStatic(req, res, url) {
  let p = url.pathname === '/' ? '/index.html' : url.pathname; p = path.normalize(decodeURIComponent(p)).replace(/^([\\/])+/, '');
  const f = path.join(PUB, p); if (!f.startsWith(PUB + path.sep) || !fs.existsSync(f) || !fs.statSync(f).isFile()) { res.writeHead(404, SECURITY); return res.end('Introuvable'); }
  res.writeHead(200, Object.assign({ 'content-type': MIME[path.extname(f)] || 'application/octet-stream', 'cache-control': 'no-store' }, SECURITY)); fs.createReadStream(f).pipe(res);
}
const server = http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url, 'http://x');
    if (url.pathname === '/api/sauvegarde' && req.method === 'GET') {
      const u = auth.userFromToken(cookies(req)[COOKIE]); if (!u || u.role !== 'admin') return send(res, 403, { erreur: 'Réservé à l\'administrateur.' });
      const tmp = path.join(db.DIR, '.sauvegarde-' + Date.now() + '.db'); db.exec(`VACUUM INTO '${tmp.replace(/'/g, "''")}'`);
      const buf = fs.readFileSync(tmp); fs.unlinkSync(tmp); log(u.login, 'sauvegarde', '');
      res.writeHead(200, { 'content-type': 'application/octet-stream', 'content-disposition': `attachment; filename="gc-connect-${core.today()}.db"`, 'cache-control': 'no-store' }); return res.end(buf);
    }
    if (url.pathname.startsWith('/api/')) return await handleApi(req, res, url);
    if (url.pathname.startsWith('/auth/')) return await handleAuth(req, res, url);
    return serveStatic(req, res, url);
  } catch (e) {
    if (!e.status) console.error(e);
    try { send(res, e.status || 500, { erreur: e.status ? e.message : 'Erreur interne.' }); } catch {}
  }
});
if (require.main === module) {
  const port = +process.env.PORT || 4580;
  server.listen(port, process.env.GC_HOST || '127.0.0.1', () => {
    console.log('GC_Connect ' + VERSION + ' sur http://127.0.0.1:' + port);
    if (process.env.GC_DEMO === '1' && !db.prepare('SELECT COUNT(*) n FROM users').get().n) require('./demo').setup();
    if (process.env.GC_OPEN === '1') { try { require('node:child_process').exec((process.platform === 'win32' ? 'start ""' : 'xdg-open') + ' http://127.0.0.1:' + port); } catch {} }
  });
}
module.exports = server;

});
__gcDef("./db",function(module,exports,require,__dirname,__filename){const { DatabaseSync } = require('node:sqlite');
const fs = require('node:fs');
const DIR = process.env.GC_DATA || 'data';
fs.mkdirSync(DIR, { recursive: true });
const db = new DatabaseSync(DIR + '/gc.db');
db.exec(`
PRAGMA journal_mode=WAL;
PRAGMA foreign_keys=ON;
CREATE TABLE IF NOT EXISTS params(cle TEXT PRIMARY KEY, valeur TEXT);
CREATE TABLE IF NOT EXISTS users(
  id INTEGER PRIMARY KEY, login TEXT NOT NULL UNIQUE COLLATE NOCASE, nom TEXT NOT NULL,
  role TEXT NOT NULL CHECK(role IN ('admin','gestionnaire','commercial','magasinier','lecture')),
  pass_hash TEXT NOT NULL, actif INTEGER NOT NULL DEFAULT 1, cree TEXT DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS sessions(token_hash TEXT PRIMARY KEY, user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE, expire INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS tentatives(cle TEXT NOT NULL, ts INTEGER NOT NULL);
CREATE INDEX IF NOT EXISTS idx_tent ON tentatives(cle, ts);
CREATE TABLE IF NOT EXISTS journal(id INTEGER PRIMARY KEY, ts TEXT DEFAULT CURRENT_TIMESTAMP, user_login TEXT, action TEXT, detail TEXT);
CREATE TABLE IF NOT EXISTS tiers(
  id INTEGER PRIMARY KEY, type TEXT NOT NULL CHECK(type IN ('client','fournisseur','les_deux')), code TEXT UNIQUE, nom TEXT NOT NULL,
  contact TEXT, tel TEXT, email TEXT, adresse TEXT, ville TEXT, nif TEXT, nis TEXT, rc TEXT, ai TEXT, ice TEXT, if_ TEXT,
  solde_initial REAL NOT NULL DEFAULT 0, plafond REAL NOT NULL DEFAULT 0, notes TEXT, actif INTEGER NOT NULL DEFAULT 1, cree TEXT DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS categories(id INTEGER PRIMARY KEY, nom TEXT NOT NULL UNIQUE);
CREATE TABLE IF NOT EXISTS articles(
  id INTEGER PRIMARY KEY, code TEXT UNIQUE, designation TEXT NOT NULL, type TEXT NOT NULL DEFAULT 'produit' CHECK(type IN ('produit','service')),
  categorie_id INTEGER REFERENCES categories(id), unite TEXT DEFAULT 'u', prix_achat REAL NOT NULL DEFAULT 0, prix_vente REAL NOT NULL DEFAULT 0,
  tva REAL NOT NULL DEFAULT 19, stock_min REAL NOT NULL DEFAULT 0, notes TEXT, actif INTEGER NOT NULL DEFAULT 1, cree TEXT DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS docs(
  id INTEGER PRIMARY KEY, type TEXT NOT NULL, numero TEXT, date TEXT NOT NULL, echeance TEXT, tiers_id INTEGER REFERENCES tiers(id),
  statut TEXT NOT NULL DEFAULT 'brouillon', source_id INTEGER, remise_pct REAL NOT NULL DEFAULT 0,
  total_ht REAL NOT NULL DEFAULT 0, total_tva REAL NOT NULL DEFAULT 0, total_ttc REAL NOT NULL DEFAULT 0, timbre REAL NOT NULL DEFAULT 0, total_net REAL NOT NULL DEFAULT 0,
  mode_reglement TEXT, reference TEXT, notes TEXT, stock_effet INTEGER NOT NULL DEFAULT 1, par TEXT, cree TEXT DEFAULT CURRENT_TIMESTAMP, valide_le TEXT
);
CREATE INDEX IF NOT EXISTS idx_docs_type ON docs(type, date);
CREATE INDEX IF NOT EXISTS idx_docs_tiers ON docs(tiers_id);
CREATE UNIQUE INDEX IF NOT EXISTS idx_docs_num ON docs(type, numero) WHERE numero IS NOT NULL;
CREATE TABLE IF NOT EXISTS lignes(
  id INTEGER PRIMARY KEY, doc_id INTEGER NOT NULL REFERENCES docs(id) ON DELETE CASCADE, pos INTEGER NOT NULL DEFAULT 0,
  article_id INTEGER REFERENCES articles(id), designation TEXT NOT NULL, qte REAL NOT NULL DEFAULT 1, unite TEXT, pu REAL NOT NULL DEFAULT 0,
  remise_pct REAL NOT NULL DEFAULT 0, tva REAL NOT NULL DEFAULT 0, total_ht REAL NOT NULL DEFAULT 0
);
CREATE INDEX IF NOT EXISTS idx_lignes_doc ON lignes(doc_id);
CREATE TABLE IF NOT EXISTS paiements(
  id INTEGER PRIMARY KEY, doc_id INTEGER REFERENCES docs(id), tiers_id INTEGER NOT NULL REFERENCES tiers(id), date TEXT NOT NULL, montant REAL NOT NULL,
  mode TEXT NOT NULL, reference TEXT, sens TEXT NOT NULL CHECK(sens IN ('in','out')), note TEXT, par TEXT, cree TEXT DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_pai_doc ON paiements(doc_id);
CREATE TABLE IF NOT EXISTS mouvements(
  id INTEGER PRIMARY KEY, article_id INTEGER NOT NULL REFERENCES articles(id), date TEXT NOT NULL, qte REAL NOT NULL, type TEXT NOT NULL,
  doc_id INTEGER, note TEXT, par TEXT, cree TEXT DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_mv_art ON mouvements(article_id);
CREATE TABLE IF NOT EXISTS relances(id INTEGER PRIMARY KEY, tiers_id INTEGER NOT NULL REFERENCES tiers(id), date TEXT NOT NULL, niveau INTEGER NOT NULL DEFAULT 1, canal TEXT, montant REAL NOT NULL DEFAULT 0, note TEXT, par TEXT, cree TEXT DEFAULT CURRENT_TIMESTAMP);
CREATE INDEX IF NOT EXISTS idx_rel_tiers ON relances(tiers_id);
CREATE TABLE IF NOT EXISTS compteurs(cle TEXT PRIMARY KEY, n INTEGER NOT NULL);
`);
const hasCol = (t, c) => db.prepare('PRAGMA table_info(' + t + ')').all().some((x) => x.name === c);
if (!hasCol('articles', 'code_barre')) db.exec('ALTER TABLE articles ADD COLUMN code_barre TEXT');
if (!hasCol('mouvements', 'depot_id')) db.exec('ALTER TABLE mouvements ADD COLUMN depot_id INTEGER NOT NULL DEFAULT 1');
db.exec(`CREATE TABLE IF NOT EXISTS depots(id INTEGER PRIMARY KEY, nom TEXT NOT NULL UNIQUE COLLATE NOCASE, adresse TEXT, actif INTEGER NOT NULL DEFAULT 1);
CREATE INDEX IF NOT EXISTS idx_mv_dep ON mouvements(depot_id);
INSERT OR IGNORE INTO depots(id,nom) VALUES(1,'Dépôt principal');`);
let depth = 0;
const tx = (fn) => {
  const sp = 'sp' + depth; db.exec(depth === 0 ? 'BEGIN' : 'SAVEPOINT ' + sp); depth++;
  try { const r = fn(); depth--; db.exec(depth === 0 ? 'COMMIT' : 'RELEASE ' + sp); return r; }
  catch (e) { depth--; try { db.exec(depth === 0 ? 'ROLLBACK' : 'ROLLBACK TO ' + sp + '; RELEASE ' + sp); } catch (x) {} throw e; }
};
const getParam = (k, def) => { const r = db.prepare('SELECT valeur FROM params WHERE cle=?').get(k); if (!r) return def; try { return JSON.parse(r.valeur); } catch { return r.valeur; } };
const setParam = (k, v) => db.prepare('INSERT INTO params(cle,valeur) VALUES(?,?) ON CONFLICT(cle) DO UPDATE SET valeur=excluded.valeur').run(k, JSON.stringify(v));
const log = (user, action, detail) => { try { db.prepare('INSERT INTO journal(user_login,action,detail) VALUES(?,?,?)').run(user || '', action, String(detail || '').slice(0, 500)); } catch (e) {} };
module.exports = db; module.exports.tx = tx; module.exports.getParam = getParam; module.exports.setParam = setParam; module.exports.log = log; module.exports.DIR = DIR;

});
__gcDef("./auth",function(module,exports,require,__dirname,__filename){// Mots de passe (scrypt), sessions (jeton aleatoire, seul son hash est stocke), limitation des essais.
const crypto = require('node:crypto');
const db = require('./db');

const SESSION_MS = 12 * 3600 * 1000;
const MAX_FAILS = 5, WINDOW_MS = 15 * 60 * 1000;

function hashPassword(pw) {
  const salt = crypto.randomBytes(16);
  const h = crypto.scryptSync(pw, salt, 64, { N: 16384, r: 8, p: 1 });
  return `scrypt$${salt.toString('hex')}$${h.toString('hex')}`;
}
function verifyPassword(pw, stored) {
  const [alg, saltHex, hashHex] = String(stored).split('$');
  if (alg !== 'scrypt') return false;
  const h = crypto.scryptSync(pw, Buffer.from(saltHex, 'hex'), 64, { N: 16384, r: 8, p: 1 });
  const ref = Buffer.from(hashHex, 'hex');
  return ref.length === h.length && crypto.timingSafeEqual(ref, h);
}
function checkPasswordPolicy(pw) {
  if (typeof pw !== 'string' || pw.length < 10) return 'Mot de passe trop court (10 caracteres minimum)';
  if (!/[A-Za-z]/.test(pw) || !/[0-9]/.test(pw)) return 'Le mot de passe doit contenir des lettres et des chiffres';
  return null;
}
const sha = (t) => crypto.createHash('sha256').update(t).digest('hex');
function createSession(userId) {
  const token = crypto.randomBytes(32).toString('hex');
  db.prepare('INSERT INTO sessions(token_hash,user_id,expire) VALUES(?,?,?)').run(sha(token), userId, Date.now() + SESSION_MS);
  return token;
}
function userFromToken(token) {
  if (!token) return null;
  db.prepare('DELETE FROM sessions WHERE expire < ?').run(Date.now());
  return db.prepare(`SELECT u.id,u.login,u.nom,u.role,s.expire AS sess_expire
    FROM sessions s JOIN users u ON u.id=s.user_id
    WHERE s.token_hash=? AND u.actif=1`).get(sha(token)) || null;
}
const hasActiveSession = (id) => { db.prepare('DELETE FROM sessions WHERE expire < ?').run(Date.now()); return !!db.prepare('SELECT 1 FROM sessions WHERE user_id=? AND expire>?').get(id, Date.now()); };
const destroySession = (token) => token && db.prepare('DELETE FROM sessions WHERE token_hash=?').run(sha(token));
const destroyUserSessions = (id) => db.prepare('DELETE FROM sessions WHERE user_id=?').run(id);

function locked(key) {
  db.prepare('DELETE FROM tentatives WHERE ts < ?').run(Date.now() - WINDOW_MS);
  return db.prepare('SELECT count(*) n FROM tentatives WHERE cle=?').get(key).n >= MAX_FAILS;
}
const fail = (key) => db.prepare('INSERT INTO tentatives(cle,ts) VALUES(?,?)').run(key, Date.now());
const clearFails = (key) => db.prepare('DELETE FROM tentatives WHERE cle=?').run(key);

// Demarrage: les essais bloquants sont remis a zero (fermer et rouvrir l'application debloque).
// Secours administrateur (non documente): fichier gc-reset.txt (ligne 1: identifiant, ligne 2: nouveau mot de passe) lu une fois au demarrage puis supprime.
try { db.prepare('DELETE FROM tentatives').run(); } catch (e) {}
try {
  const fs = require('node:fs'), path = require('node:path'), f = path.join(process.env.GC_DATA || 'data', 'gc-reset.txt');
  if (fs.existsSync(f)) {
    const [login, pw] = fs.readFileSync(f, 'utf8').split(/\r?\n/).map((x) => x.trim());
    const u = login && db.prepare('SELECT id FROM users WHERE login=? COLLATE NOCASE AND actif=1').get(login);
    try { fs.unlinkSync(f); } catch (e) {}
    if (u && !checkPasswordPolicy(pw)) { db.prepare('UPDATE users SET pass_hash=? WHERE id=?').run(hashPassword(pw), u.id); destroyUserSessions(u.id); console.log('Mot de passe reinitialise pour ' + login); }
    else console.log('reinitialisation ignoree');
  }
} catch (e) {}

module.exports = { hashPassword, verifyPassword, checkPasswordPolicy, createSession, userFromToken, destroySession, destroyUserSessions, hasActiveSession, locked, fail, clearFails, SESSION_MS };

});
__gcDef("./core",function(module,exports,require,__dirname,__filename){// Logique metier GC_Connect: documents, stock, paiements, rapports. Utilise par server.js et demo.js.
const db = require('./db');
const G = require('./public/calc.js');
const { tx, getParam, log } = db;
const r2 = G.r2;
const TYPES = {
  devis: { pref: 'DV', lib: 'Devis', sens: 'vente' },
  commande: { pref: 'BC', lib: 'Bon de commande', sens: 'vente' },
  bl: { pref: 'BL', lib: 'Bon de livraison', sens: 'vente', stock: -1 },
  facture: { pref: 'FA', lib: 'Facture', sens: 'vente', stock: -1, paye: 'in' },
  avoir: { pref: 'AV', lib: 'Avoir', sens: 'vente', stock: 1, paye: 'out' },
  achat_commande: { pref: 'CF', lib: 'Commande fournisseur', sens: 'achat' },
  achat_reception: { pref: 'BR', lib: 'Bon de réception', sens: 'achat', stock: 1 },
  achat_facture: { pref: 'FF', lib: 'Facture fournisseur', sens: 'achat', stock: 1, paye: 'out' },
  achat_avoir: { pref: 'AF', lib: 'Avoir fournisseur', sens: 'achat', stock: -1, paye: 'in' }
};
const CONVERT = { devis: ['commande', 'bl', 'facture'], commande: ['bl', 'facture'], bl: ['facture'], facture: ['avoir'], achat_commande: ['achat_reception', 'achat_facture'], achat_reception: ['achat_facture'], achat_facture: ['achat_avoir'] };
const MODES = ['especes', 'cheque', 'virement', 'carte', 'traite'];
const err = (m, code) => Object.assign(new Error(m), { status: code || 400 });
const today = () => new Date().toISOString().slice(0, 10);
const num = (x) => { const n = Number(x); return Number.isFinite(n) ? n : 0; };
const str = (x, max) => (x == null ? '' : String(x)).trim().slice(0, max || 200);
const pays = () => getParam('pays', 'DZ');
const validDate = (d) => /^\d{4}-\d{2}-\d{2}$/.test(d) && !isNaN(Date.parse(d));

// ---------- Tiers ----------
const TIERS_F = ['type', 'code', 'nom', 'contact', 'tel', 'email', 'adresse', 'ville', 'nif', 'nis', 'rc', 'ai', 'ice', 'if_', 'solde_initial', 'plafond', 'notes', 'actif'];
function tiersClean(b, id) {
  const t = {}; for (const k of TIERS_F) t[k] = b[k];
  t.nom = str(t.nom, 120); if (!t.nom) throw err('Le nom est obligatoire.');
  if (!['client', 'fournisseur', 'les_deux'].includes(t.type)) t.type = 'client';
  for (const k of ['contact', 'tel', 'email', 'ville', 'nif', 'nis', 'rc', 'ai', 'ice', 'if_']) t[k] = str(t[k], 80);
  t.adresse = str(t.adresse, 250); t.notes = str(t.notes, 1000);
  t.solde_initial = r2(num(t.solde_initial)); t.plafond = Math.max(0, r2(num(t.plafond))); t.actif = t.actif === 0 || t.actif === false ? 0 : 1;
  t.code = str(t.code, 30) || nextCode(t.type === 'fournisseur' ? 'F' : 'C', 'tiers', id);
  return t;
}
function nextCode(pref, table, id) {
  const col = 'code'; const rows = db.prepare(`SELECT ${col} c FROM ${table} WHERE ${col} LIKE ?`).all(pref + '%');
  let mx = 0; for (const r of rows) { const m = /^[A-Z]+-?(\d+)$/.exec(r.c || ''); if (m) mx = Math.max(mx, +m[1]); }
  return pref + String(mx + 1).padStart(4, '0');
}
function tiersSave(b, id, user) {
  const t = tiersClean(b, id);
  return tx(() => {
    if (db.prepare('SELECT 1 FROM tiers WHERE code=? AND id IS NOT ?').get(t.code, id || null)) throw err('Ce code existe déjà.');
    if (id) { const sets = TIERS_F.map((k) => k + '=?').join(','); db.prepare(`UPDATE tiers SET ${sets} WHERE id=?`).run(...TIERS_F.map((k) => t[k]), id); log(user, 'tiers.modif', t.code + ' ' + t.nom); return id; }
    const r = db.prepare(`INSERT INTO tiers(${TIERS_F.join(',')}) VALUES(${TIERS_F.map(() => '?').join(',')})`).run(...TIERS_F.map((k) => t[k]));
    log(user, 'tiers.ajout', t.code + ' ' + t.nom); return Number(r.lastInsertRowid);
  });
}
function tiersDelete(id, user) {
  if (db.prepare('SELECT 1 FROM docs WHERE tiers_id=?').get(id) || db.prepare('SELECT 1 FROM paiements WHERE tiers_id=?').get(id)) throw err('Ce tiers a des documents ou des paiements: désactivez-le au lieu de le supprimer.');
  db.prepare('DELETE FROM tiers WHERE id=?').run(id); log(user, 'tiers.suppr', id);
}
const POS = `(t.solde_initial
  + COALESCE((SELECT SUM(total_net) FROM docs WHERE tiers_id=t.id AND statut IN ('valide','accepte') AND type='facture'),0)
  - COALESCE((SELECT SUM(total_net) FROM docs WHERE tiers_id=t.id AND statut IN ('valide','accepte') AND type='avoir'),0)
  - COALESCE((SELECT SUM(total_net) FROM docs WHERE tiers_id=t.id AND statut IN ('valide','accepte') AND type='achat_facture'),0)
  + COALESCE((SELECT SUM(total_net) FROM docs WHERE tiers_id=t.id AND statut IN ('valide','accepte') AND type='achat_avoir'),0)
  - COALESCE((SELECT SUM(montant) FROM paiements WHERE tiers_id=t.id AND sens='in'),0)
  + COALESCE((SELECT SUM(montant) FROM paiements WHERE tiers_id=t.id AND sens='out'),0))`;
function tiersList(q) {
  const w = ['1=1'], a = [];
  if (q.type === 'client') w.push("t.type IN ('client','les_deux')"); else if (q.type === 'fournisseur') w.push("t.type IN ('fournisseur','les_deux')");
  if (q.actif !== 'all') w.push('t.actif=1');
  if (q.q) { w.push('(t.nom LIKE ? OR t.code LIKE ? OR t.tel LIKE ? OR t.ville LIKE ?)'); const l = '%' + q.q + '%'; a.push(l, l, l, l); }
  return db.prepare(`SELECT t.*, ROUND(${POS},2) AS position FROM tiers t WHERE ${w.join(' AND ')} ORDER BY t.nom COLLATE NOCASE LIMIT 2000`).all(...a);
}
function tiersGet(id) { return db.prepare(`SELECT t.*, ROUND(${POS},2) AS position FROM tiers t WHERE t.id=?`).get(id); }
function releve(id) {
  const t = tiersGet(id); if (!t) throw err('Tiers introuvable.', 404);
  const ev = [];
  for (const d of db.prepare("SELECT id,type,numero,date,total_net FROM docs WHERE tiers_id=? AND type IN ('facture','avoir','achat_facture','achat_avoir') AND statut IN ('valide','accepte')").all(id))
    ev.push({ date: d.date, lib: TYPES[d.type].lib + ' ' + d.numero, doc_id: d.id, debit: d.type === 'facture' ? d.total_net : d.type === 'achat_avoir' ? d.total_net : 0, credit: d.type === 'avoir' ? d.total_net : d.type === 'achat_facture' ? d.total_net : 0 });
  for (const p of db.prepare('SELECT * FROM paiements WHERE tiers_id=?').all(id))
    ev.push({ date: p.date, lib: 'Règlement ' + p.mode + (p.reference ? ' ' + p.reference : ''), debit: p.sens === 'out' ? p.montant : 0, credit: p.sens === 'in' ? p.montant : 0 });
  ev.sort((a, b) => a.date.localeCompare(b.date)); let solde = t.solde_initial;
  for (const e of ev) { solde = r2(solde + e.debit - e.credit); e.solde = solde; }
  return { tiers: t, solde_initial: t.solde_initial, lignes: ev, position: solde };
}

// ---------- Articles ----------
const ART_F = ['code', 'code_barre', 'designation', 'type', 'categorie_id', 'unite', 'prix_achat', 'prix_vente', 'tva', 'stock_min', 'notes', 'actif'];
function categorieId(nom) {
  nom = str(nom, 60); if (!nom) return null;
  const r = db.prepare('SELECT id FROM categories WHERE nom=? COLLATE NOCASE').get(nom); if (r) return r.id;
  return Number(db.prepare('INSERT INTO categories(nom) VALUES(?)').run(nom).lastInsertRowid);
}
function articleSave(b, id, user) {
  const a = {}; for (const k of ART_F) a[k] = b[k];
  a.designation = str(a.designation, 160); if (!a.designation) throw err('La désignation est obligatoire.');
  a.type = a.type === 'service' ? 'service' : 'produit'; a.unite = str(a.unite, 12) || 'u';
  a.prix_achat = Math.max(0, r2(num(a.prix_achat))); a.prix_vente = Math.max(0, r2(num(a.prix_vente)));
  a.tva = num(a.tva); if (!G.PAYS[pays()].tva.includes(a.tva)) a.tva = G.PAYS[pays()].tvaDef;
  a.stock_min = Math.max(0, num(a.stock_min)); a.notes = str(a.notes, 1000); a.actif = a.actif === 0 || a.actif === false ? 0 : 1;
  if (b.categorie !== undefined) a.categorie_id = categorieId(b.categorie); else a.categorie_id = a.categorie_id ? +a.categorie_id : null;
  return tx(() => {
    a.code_barre = str(a.code_barre, 40) || null;
    if (a.code_barre && db.prepare('SELECT 1 FROM articles WHERE code_barre=? AND id IS NOT ?').get(a.code_barre, id || null)) throw err('Ce code-barres est déjà utilisé.');
    a.code = str(a.code, 30) || nextCode('A', 'articles', id);
    if (db.prepare('SELECT 1 FROM articles WHERE code=? AND id IS NOT ?').get(a.code, id || null)) throw err('Ce code article existe déjà.');
    if (id) { db.prepare(`UPDATE articles SET ${ART_F.map((k) => k + '=?').join(',')} WHERE id=?`).run(...ART_F.map((k) => a[k]), id); log(user, 'article.modif', a.code); return id; }
    const r = db.prepare(`INSERT INTO articles(${ART_F.join(',')}) VALUES(${ART_F.map(() => '?').join(',')})`).run(...ART_F.map((k) => a[k]));
    const nid = Number(r.lastInsertRowid);
    const q0 = num(b.stock_initial); if (a.type === 'produit' && q0) db.prepare("INSERT INTO mouvements(article_id,date,qte,type,note,par) VALUES(?,?,?,?,?,?)").run(nid, today(), q0, 'ajustement', 'Stock initial', user);
    log(user, 'article.ajout', a.code); return nid;
  });
}
function articleDelete(id, user) {
  if (db.prepare('SELECT 1 FROM lignes WHERE article_id=?').get(id) || db.prepare('SELECT 1 FROM mouvements WHERE article_id=? AND type<>\'ajustement\'').get(id)) throw err('Cet article est utilisé dans des documents: désactivez-le.');
  tx(() => { db.prepare('DELETE FROM mouvements WHERE article_id=?').run(id); db.prepare('DELETE FROM articles WHERE id=?').run(id); }); log(user, 'article.suppr', id);
}
const STK = '(SELECT COALESCE(SUM(qte),0) FROM mouvements WHERE article_id=a.id)';
function articleList(q) {
  const w = ['1=1'], a = [];
  if (q.actif !== 'all') w.push('a.actif=1');
  if (q.q) { w.push('(a.designation LIKE ? OR a.code LIKE ? OR a.code_barre LIKE ?)'); a.push('%' + q.q + '%', '%' + q.q + '%', '%' + q.q + '%'); }
  if (q.categorie) { w.push('a.categorie_id=?'); a.push(+q.categorie); }
  if (q.bas === '1') w.push(`a.type='produit' AND a.stock_min>0 AND ${STK}<=a.stock_min`);
  return db.prepare(`SELECT a.*, c.nom AS categorie, ${STK} AS stock FROM articles a LEFT JOIN categories c ON c.id=a.categorie_id WHERE ${w.join(' AND ')} ORDER BY a.designation COLLATE NOCASE LIMIT 3000`).all(...a);
}
const stockOf = (id) => num(db.prepare('SELECT COALESCE(SUM(qte),0) s FROM mouvements WHERE article_id=?').get(id).s);
function stockAjust(b, user) {
  const art = db.prepare('SELECT * FROM articles WHERE id=?').get(+b.article_id); if (!art || art.type !== 'produit') throw err('Article introuvable ou sans suivi de stock.');
  const q = num(b.qte); if (!q) throw err('Quantité nulle.');
  if (!getParam('stock_negatif', false) && stockOf(art.id) + q < 0) throw err('Le stock deviendrait négatif.');
  db.prepare('INSERT INTO mouvements(article_id,date,qte,type,note,par) VALUES(?,?,?,?,?,?)').run(art.id, validDate(b.date) ? b.date : today(), q, 'ajustement', str(b.note, 200) || 'Ajustement', user);
  log(user, 'stock.ajust', art.code + ' ' + q);
}
function depotsList() {
  return db.prepare("SELECT d.*, COALESCE((SELECT SUM(m.qte*a.prix_achat) FROM mouvements m JOIN articles a ON a.id=m.article_id WHERE m.depot_id=d.id),0) AS valeur, (SELECT COUNT(DISTINCT m.article_id) FROM mouvements m WHERE m.depot_id=d.id) AS nb FROM depots d ORDER BY d.id").all().map((d) => ({ ...d, valeur: r2(d.valeur) }));
}
function depotSave(b, id, user) {
  const nom = str(b.nom, 60); if (!nom) throw err('Le nom du dépôt est obligatoire.');
  if (db.prepare('SELECT 1 FROM depots WHERE nom=? COLLATE NOCASE AND id IS NOT ?').get(nom, id || null)) throw err('Ce dépôt existe déjà.');
  if (id) { db.prepare('UPDATE depots SET nom=?, adresse=?, actif=? WHERE id=?').run(nom, str(b.adresse, 160), b.actif === 0 || b.actif === false ? 0 : 1, id); log(user, 'depot.modif', nom); return id; }
  log(user, 'depot.ajout', nom); return Number(db.prepare('INSERT INTO depots(nom,adresse) VALUES(?,?)').run(nom, str(b.adresse, 160)).lastInsertRowid);
}
function stockDepots() {
  const deps = db.prepare('SELECT id,nom FROM depots WHERE actif=1 ORDER BY id').all();
  const rows = db.prepare("SELECT a.id, a.code, a.designation, a.unite, m.depot_id, SUM(m.qte) q FROM articles a JOIN mouvements m ON m.article_id=a.id WHERE a.type='produit' AND a.actif=1 GROUP BY a.id, m.depot_id ORDER BY a.designation COLLATE NOCASE").all();
  const map = new Map(); for (const r of rows) { let x = map.get(r.id); if (!x) map.set(r.id, (x = { id: r.id, code: r.code, designation: r.designation, unite: r.unite, par: {} })); x.par[r.depot_id] = r2(r.q); }
  return { depots: deps, articles: [...map.values()] };
}
function stockTransfert(b, user) {
  const art = db.prepare('SELECT * FROM articles WHERE id=?').get(+b.article_id); if (!art || art.type !== 'produit') throw err('Article introuvable ou sans suivi de stock.');
  const de = +b.de, vers = +b.vers, q = num(b.qte);
  if (!db.prepare('SELECT 1 FROM depots WHERE id=?').get(de) || !db.prepare('SELECT 1 FROM depots WHERE id=?').get(vers)) throw err('Dépôt introuvable.');
  if (de === vers) throw err('Choisissez deux dépôts différents.'); if (!(q > 0)) throw err('Quantité invalide.');
  const dispo = num(db.prepare('SELECT COALESCE(SUM(qte),0) s FROM mouvements WHERE article_id=? AND depot_id=?').get(art.id, de).s);
  if (!getParam('stock_negatif', false) && dispo - q < -0.0001) throw err('Stock insuffisant dans ce dépôt (disponible: ' + dispo + ').');
  const d = validDate(b.date) ? b.date : today(), note = 'Transfert ' + str(b.note, 100);
  tx(() => { const ins = db.prepare('INSERT INTO mouvements(article_id,date,qte,type,note,par,depot_id) VALUES(?,?,?,?,?,?,?)'); ins.run(art.id, d, -q, 'transfert', note.trim(), user, de); ins.run(art.id, d, q, 'transfert', note.trim(), user, vers); });
  log(user, 'stock.transfert', art.code + ' ' + q);
}
function mouvements(articleId) {
  return db.prepare("SELECT m.*, d.numero, d.type AS doc_type FROM mouvements m LEFT JOIN docs d ON d.id=m.doc_id WHERE m.article_id=? ORDER BY m.date DESC, m.id DESC LIMIT 300").all(articleId);
}

// ---------- Documents ----------
function nextNumero(type, date) {
  const y = date.slice(0, 4), key = type + '|' + y;
  db.prepare('INSERT INTO compteurs(cle,n) VALUES(?,0) ON CONFLICT(cle) DO NOTHING').run(key);
  db.prepare('UPDATE compteurs SET n=n+1 WHERE cle=?').run(key);
  const n = db.prepare('SELECT n FROM compteurs WHERE cle=?').get(key).n;
  return TYPES[type].pref + '-' + y + '-' + String(n).padStart(4, '0');
}
function cleanLignes(ls) {
  if (!Array.isArray(ls)) ls = []; const P = G.PAYS[pays()];
  return ls.filter((l) => str(l.designation) || l.article_id).slice(0, 300).map((l, i) => {
    const o = { pos: i, article_id: l.article_id ? +l.article_id : null, designation: str(l.designation, 300), qte: num(l.qte), unite: str(l.unite, 12), pu: Math.max(0, r2(num(l.pu))), remise_pct: Math.min(100, Math.max(0, num(l.remise_pct))), tva: num(l.tva) };
    if (!o.designation) throw err('Ligne ' + (i + 1) + ': désignation manquante.');
    if (o.qte <= 0) throw err('Ligne ' + (i + 1) + ': quantité invalide.');
    if (!P.tva.includes(o.tva)) throw err('Ligne ' + (i + 1) + ': taux de TVA ' + o.tva + ' % non valide pour ' + P.nom + '.');
    o.total_ht = G.lineHT(o); return o;
  });
}
function applyTotals(d, lignes) {
  const T = G.docTotals(lignes, d.remise_pct, { timbre: pays() === 'DZ' && getParam('timbre_actif', true) && d.mode_reglement === 'especes' && TYPES[d.type].paye === 'in' && d.type === 'facture' });
  d.total_ht = T.ht_net; d.total_tva = T.tva; d.total_ttc = T.ttc; d.timbre = T.timbre; d.total_net = T.net; return T;
}
function docSave(b, id, user) {
  const type = id ? db.prepare('SELECT type FROM docs WHERE id=?').get(id)?.type : b.type;
  if (!TYPES[type]) throw err('Type de document inconnu.');
  const TY = TYPES[type];
  return tx(() => {
    let old = null;
    if (id) { old = db.prepare('SELECT * FROM docs WHERE id=?').get(id); if (!old) throw err('Document introuvable.', 404); if (old.statut !== 'brouillon') throw err('Seul un brouillon peut être modifié.'); }
    const t = db.prepare('SELECT * FROM tiers WHERE id=?').get(+b.tiers_id);
    if (!t) throw err(TY.sens === 'vente' ? 'Choisissez un client.' : 'Choisissez un fournisseur.');
    if (TY.sens === 'vente' && t.type === 'fournisseur') throw err('Ce tiers est un fournisseur.'); if (TY.sens === 'achat' && t.type === 'client') throw err('Ce tiers est un client.');
    const date = validDate(b.date) ? b.date : today();
    let ech = validDate(b.echeance) ? b.echeance : null;
    const lignes = cleanLignes(b.lignes); if (!lignes.length) throw err('Ajoutez au moins une ligne.');
    const d = { type, date, echeance: ech, tiers_id: t.id, remise_pct: Math.min(100, Math.max(0, num(b.remise_pct))), mode_reglement: MODES.includes(b.mode_reglement) ? b.mode_reglement : null,
      reference: str(b.reference, 80), notes: str(b.notes, 1500), source_id: old ? old.source_id : (b.source_id ? +b.source_id : null), stock_effet: b.stock_effet === undefined && old ? old.stock_effet : (b.stock_effet === 0 || b.stock_effet === false ? 0 : 1) };
    applyTotals(d, lignes);
    let did = id;
    if (id) { db.prepare('UPDATE docs SET date=?,echeance=?,tiers_id=?,remise_pct=?,mode_reglement=?,reference=?,notes=?,stock_effet=?,total_ht=?,total_tva=?,total_ttc=?,timbre=?,total_net=? WHERE id=?')
      .run(d.date, d.echeance, d.tiers_id, d.remise_pct, d.mode_reglement, d.reference, d.notes, d.stock_effet, d.total_ht, d.total_tva, d.total_ttc, d.timbre, d.total_net, id); db.prepare('DELETE FROM lignes WHERE doc_id=?').run(id); }
    else did = Number(db.prepare('INSERT INTO docs(type,date,echeance,tiers_id,remise_pct,mode_reglement,reference,notes,stock_effet,total_ht,total_tva,total_ttc,timbre,total_net,source_id,par) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)')
      .run(d.type, d.date, d.echeance, d.tiers_id, d.remise_pct, d.mode_reglement, d.reference, d.notes, d.stock_effet, d.total_ht, d.total_tva, d.total_ttc, d.timbre, d.total_net, d.source_id, user).lastInsertRowid);
    const ins = db.prepare('INSERT INTO lignes(doc_id,pos,article_id,designation,qte,unite,pu,remise_pct,tva,total_ht) VALUES(?,?,?,?,?,?,?,?,?,?)');
    for (const l of lignes) ins.run(did, l.pos, l.article_id, l.designation, l.qte, l.unite, l.pu, l.remise_pct, l.tva, l.total_ht);
    log(user, id ? 'doc.modif' : 'doc.creation', TY.lib + ' #' + did); return did;
  });
}
function paidOf(id) { return r2(num(db.prepare('SELECT COALESCE(SUM(montant),0) s FROM paiements WHERE doc_id=?').get(id).s)); }
const PARTIEL = { commande: 'bl', achat_commande: 'achat_reception' };
const lkey = (l) => (l.article_id ? 'a' + l.article_id : 'd' + l.designation);
function livraisonReste(d, vers) {
  const liv = {}; db.prepare("SELECT id FROM docs WHERE source_id=? AND type=? AND statut<>'annule'").all(d.id, vers).forEach((x) => db.prepare('SELECT article_id, designation, qte FROM lignes WHERE doc_id=?').all(x.id).forEach((l) => { liv[lkey(l)] = (liv[lkey(l)] || 0) + l.qte; }));
  return d.lignes.map((l) => { const k = lkey(l), dej = Math.min(liv[k] || 0, l.qte); liv[k] = (liv[k] || 0) - dej; return r2(l.qte - dej); });
}
function docGet(id) {
  const d = db.prepare('SELECT d.*, t.nom AS tiers_nom FROM docs d LEFT JOIN tiers t ON t.id=d.tiers_id WHERE d.id=?').get(id); if (!d) return null;
  d.lignes = db.prepare('SELECT l.*, a.code AS article_code FROM lignes l LEFT JOIN articles a ON a.id=l.article_id WHERE l.doc_id=? ORDER BY l.pos').all(id);
  d.tiers = db.prepare('SELECT * FROM tiers WHERE id=?').get(d.tiers_id);
  d.paiements = db.prepare('SELECT * FROM paiements WHERE doc_id=? ORDER BY date,id').all(id);
  d.paye = r2(d.paiements.reduce((s, p) => s + p.montant, 0)); d.reste = TYPES[d.type].paye ? r2(d.total_net - d.paye) : 0;
  d.totaux = G.docTotals(d.lignes, d.remise_pct, { timbre: d.timbre > 0 });
  d.source = d.source_id ? db.prepare('SELECT id,type,numero FROM docs WHERE id=?').get(d.source_id) : null;
  d.derives = db.prepare('SELECT id,type,numero,statut FROM docs WHERE source_id=?').all(id);
  const pt = PARTIEL[d.type]; if (pt) { const rs = livraisonReste(d, pt); d.lignes.forEach((l, i) => { l.livre = r2(l.qte - rs[i]); l.reste = rs[i]; }); d.reste_livraison = r2(rs.reduce((a, b) => a + b, 0)); }
  return d;
}
function docList(q) {
  const w = ['1=1'], a = [];
  if (q.type) { const ts = String(q.type).split(',').filter((x) => TYPES[x]); if (ts.length) { w.push(`d.type IN (${ts.map(() => '?').join(',')})`); a.push(...ts); } }
  if (q.sens) { const ts = Object.keys(TYPES).filter((k) => TYPES[k].sens === q.sens); w.push(`d.type IN (${ts.map(() => '?').join(',')})`); a.push(...ts); }
  if (q.statut) { w.push('d.statut=?'); a.push(q.statut); }
  if (q.tiers) { w.push('d.tiers_id=?'); a.push(+q.tiers); }
  if (q.from) { w.push('d.date>=?'); a.push(q.from); } if (q.to) { w.push('d.date<=?'); a.push(q.to); }
  if (q.q) { w.push('(d.numero LIKE ? OR t.nom LIKE ? OR d.reference LIKE ?)'); const l = '%' + q.q + '%'; a.push(l, l, l); }
  if (q.impaye === '1') w.push("d.type IN ('facture','achat_facture') AND d.statut='valide' AND d.total_net - COALESCE((SELECT SUM(montant) FROM paiements WHERE doc_id=d.id),0) > 0.004");
  const lim = Math.min(500, +q.limit || 200);
  const rows = db.prepare(`SELECT d.id,d.type,d.numero,d.date,d.echeance,d.statut,d.total_ht,d.total_tva,d.total_ttc,d.timbre,d.total_net,d.tiers_id,t.nom AS tiers_nom,d.reference,
    COALESCE((SELECT SUM(montant) FROM paiements WHERE doc_id=d.id),0) AS paye FROM docs d LEFT JOIN tiers t ON t.id=d.tiers_id WHERE ${w.join(' AND ')} ORDER BY d.date DESC, d.id DESC LIMIT ${lim}`).all(...a);
  for (const r of rows) { r.paye = r2(r.paye); r.reste = TYPES[r.type].paye && r.statut === 'valide' ? r2(r.total_net - r.paye) : 0; }
  return rows;
}
function docValider(id, user) {
  return tx(() => {
    const d = docGet(id); if (!d) throw err('Document introuvable.', 404); if (d.statut !== 'brouillon') throw err('Ce document est déjà validé.');
    const TY = TYPES[d.type];
    if (TY.stock && d.stock_effet) {
      const src = d.source_id ? db.prepare('SELECT * FROM docs WHERE id=?').get(d.source_id) : null;
      const srcStock = src && TYPES[src.type].stock && src.stock_effet && ['valide', 'accepte'].includes(src.statut) && src.type !== 'facture';
      if (!srcStock || d.type === 'avoir' || d.type === 'achat_avoir') {
        const need = {}; for (const l of d.lignes) if (l.article_id) need[l.article_id] = (need[l.article_id] || 0) + l.qte;
        for (const [aid, q] of Object.entries(need)) {
          const art = db.prepare('SELECT * FROM articles WHERE id=?').get(+aid); if (!art || art.type !== 'produit') continue;
          if (TY.stock < 0 && !getParam('stock_negatif', false) && stockOf(art.id) - q < -0.0001) throw err('Stock insuffisant pour « ' + art.designation + ' » (disponible: ' + stockOf(art.id) + ').');
          db.prepare('INSERT INTO mouvements(article_id,date,qte,type,doc_id,note,par) VALUES(?,?,?,?,?,?,?)').run(art.id, d.date, TY.stock * q, d.type, d.id, TY.lib, user);
        }
      }
    }
    if (TY.paye && !d.echeance && d.tiers) { const dj = num(getParam('delai_echeance', 30)); const e = new Date(d.date + 'T00:00:00Z'); e.setUTCDate(e.getUTCDate() + dj); db.prepare('UPDATE docs SET echeance=? WHERE id=?').run(e.toISOString().slice(0, 10), id); }
    const numero = nextNumero(d.type, d.date);
    db.prepare("UPDATE docs SET statut='valide', numero=?, valide_le=CURRENT_TIMESTAMP WHERE id=?").run(numero, id);
    log(user, 'doc.valide', numero); return numero;
  });
}
function docSupprimer(id, user) {
  const d = db.prepare('SELECT * FROM docs WHERE id=?').get(id); if (!d) throw err('Document introuvable.', 404);
  if (d.statut !== 'brouillon') throw err('Seul un brouillon peut être supprimé. Pour une facture validée, créez un avoir.');
  db.prepare('DELETE FROM docs WHERE id=?').run(id); log(user, 'doc.suppr', TYPES[d.type].lib + ' brouillon #' + id);
}
function docStatut(id, statut, user) {
  const d = db.prepare('SELECT * FROM docs WHERE id=?').get(id); if (!d) throw err('Document introuvable.', 404);
  if (d.statut === 'brouillon') throw err('Validez le document d\'abord.');
  if (statut === 'annule') {
    if (!['devis', 'commande', 'achat_commande'].includes(d.type)) throw err('Ce type de document ne peut pas être annulé (créez un avoir ou une régularisation de stock).');
    if (db.prepare("SELECT 1 FROM docs WHERE source_id=? AND statut<>'annule'").get(id)) throw err('Des documents ont été créés à partir de celui-ci.');
  } else if (statut === 'accepte' || statut === 'refuse') { if (!['devis', 'commande'].includes(d.type)) throw err('Action non prévue pour ce document.'); if (d.statut === 'annule') throw err('Document annulé.'); }
  else throw err('Statut inconnu.');
  db.prepare('UPDATE docs SET statut=? WHERE id=?').run(statut, id); log(user, 'doc.statut', d.numero + ' ' + statut);
}
function docConvertir(id, vers, user, date, quantites) {
  const d = docGet(id); if (!d) throw err('Document introuvable.', 404);
  if (d.statut === 'brouillon' || d.statut === 'annule' || d.statut === 'refuse') throw err('Validez le document avant de le transformer.');
  if (!(CONVERT[d.type] || []).includes(vers)) throw err('Transformation non prévue.');
  const partiel = PARTIEL[d.type] === vers; let lignes = d.lignes;
  if (partiel) {
    const rs = livraisonReste(d, vers); const qs = quantites || {};
    lignes = d.lignes.map((l, i) => { let q = qs[l.id] === undefined ? rs[i] : num(qs[l.id]); q = Math.min(rs[i], Math.max(0, q)); return { ...l, qte: q }; }).filter((l) => l.qte > 0);
    if (!lignes.length) throw err(rs.every((x) => x <= 0) ? 'Tout est déjà livré.' : 'Indiquez au moins une quantité à livrer.');
  } else {
    const dup = db.prepare("SELECT numero FROM docs WHERE source_id=? AND type=? AND statut<>'annule'").get(id, vers);
    if (dup) throw err('Déjà transformé: ' + (dup.numero || 'brouillon') + '.');
  }
  const dec = d.source_id ? null : null;
  const stockDone = TYPES[d.type].stock && d.stock_effet && vers !== 'avoir' && vers !== 'achat_avoir';
  const nid = docSave({ type: vers, tiers_id: d.tiers_id, date: validDate(date) ? date : today(), remise_pct: d.remise_pct, mode_reglement: d.mode_reglement, reference: d.numero, notes: d.notes, source_id: d.id,
    stock_effet: stockDone ? 0 : 1, lignes }, null, user);
  if (d.type === 'devis' && d.statut === 'valide') db.prepare("UPDATE docs SET statut='accepte' WHERE id=?").run(id);
  return nid;
}
function docDupliquer(id, user) {
  const d = docGet(id); if (!d) throw err('Document introuvable.', 404);
  return docSave({ type: d.type, tiers_id: d.tiers_id, date: today(), remise_pct: d.remise_pct, mode_reglement: d.mode_reglement, reference: '', notes: d.notes, stock_effet: 1, lignes: d.lignes }, null, user);
}
function paiementAdd(docId, b, user) {
  return tx(() => {
    const d = docGet(docId); if (!d) throw err('Document introuvable.', 404);
    const sens = TYPES[d.type].paye; if (!sens) throw err('Pas de règlement sur ce type de document.');
    if (d.statut !== 'valide') throw err('Validez le document avant d\'enregistrer un règlement.');
    const m = r2(num(b.montant)); if (m <= 0) throw err('Montant invalide.');
    if (m > d.reste + 0.004) throw err('Le montant dépasse le reste à payer (' + G.fmt(d.reste) + ').');
    if (!MODES.includes(b.mode)) throw err('Mode de règlement invalide.');
    const date = validDate(b.date) ? b.date : today();
    const id = Number(db.prepare('INSERT INTO paiements(doc_id,tiers_id,date,montant,mode,reference,sens,note,par) VALUES(?,?,?,?,?,?,?,?,?)').run(d.id, d.tiers_id, date, m, b.mode, str(b.reference, 80), sens, str(b.note, 200), user).lastInsertRowid);
    log(user, 'paiement', d.numero + ' ' + m); return id;
  });
}
function paiementDelete(id, user) {
  const p = db.prepare('SELECT * FROM paiements WHERE id=?').get(id); if (!p) throw err('Règlement introuvable.', 404);
  db.prepare('DELETE FROM paiements WHERE id=?').run(id); log(user, 'paiement.suppr', p.doc_id + ' ' + p.montant);
}
function paiementAvance(b, user) { // acompte / avance sans document
  const t = db.prepare('SELECT * FROM tiers WHERE id=?').get(+b.tiers_id); if (!t) throw err('Tiers introuvable.');
  const m = r2(num(b.montant)); if (m <= 0) throw err('Montant invalide.'); if (!MODES.includes(b.mode)) throw err('Mode de règlement invalide.');
  const sens = b.sens === 'out' ? 'out' : 'in';
  db.prepare('INSERT INTO paiements(doc_id,tiers_id,date,montant,mode,reference,sens,note,par) VALUES(NULL,?,?,?,?,?,?,?,?)').run(t.id, validDate(b.date) ? b.date : today(), m, b.mode, str(b.reference, 80), sens, str(b.note, 200) || 'Avance / règlement global', user);
  log(user, 'paiement.avance', t.nom + ' ' + m);
}
function chequeModeles() { const r = getParam('cheque_modeles', []); return Array.isArray(r) ? r : []; }
function chequeModelesSave(b) {
  if (!Array.isArray(b) || !b.length || b.length > 30) throw err('Modèles invalides.');
  const n = (v, lo, hi, d) => { v = Number(v); return Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : d; }; const ids = new Set();
  const out = b.map((m, i) => { let id = str(m.id, 20).replace(/[^A-Za-z0-9_-]/g, '') || 'm' + i; while (ids.has(id)) id += 'x'; ids.add(id); const champs = {};
    for (const k of ['montant', 'lettres1', 'lettres2', 'benef', 'lieu', 'date']) { const c = (m.champs || {})[k] || {}; champs[k] = { x: n(c.x, -50, 400, 10), y: n(c.y, -50, 300, 10), w: n(c.w, 5, 300, 60), s: n(c.s, 5, 30, 10) }; }
    return { id, verif: ['format', 'inconnu'].includes(m.verif) ? m.verif : '', nom: str(m.nom, 50) || 'Modèle ' + (i + 1), l: n(m.l, 50, 400, 175), h: n(m.h, 30, 300, 80), dx: n(m.dx, -30, 30, 0), dy: n(m.dy, -30, 30, 0), champs }; });
  db.setParam('cheque_modeles', out); return out;
}
function paiementsList(q) {
  const w = ['1=1'], a = [];
  if (q.from) { w.push('p.date>=?'); a.push(q.from); } if (q.to) { w.push('p.date<=?'); a.push(q.to); } if (q.sens) { w.push('p.sens=?'); a.push(q.sens); }
  if (q.tiers) { w.push('p.tiers_id=?'); a.push(+q.tiers); }
  return db.prepare(`SELECT p.*, t.nom AS tiers_nom, d.numero AS doc_numero, d.type AS doc_type FROM paiements p JOIN tiers t ON t.id=p.tiers_id LEFT JOIN docs d ON d.id=p.doc_id WHERE ${w.join(' AND ')} ORDER BY p.date DESC, p.id DESC LIMIT 500`).all(...a);
}

// ---------- Rapports ----------
const VAL = "d.statut IN ('valide','accepte')";
function dashboard() {
  const y = today().slice(0, 4), m = today().slice(0, 7);
  const ca = (from) => num(db.prepare(`SELECT COALESCE(SUM(CASE d.type WHEN 'avoir' THEN -d.total_ht ELSE d.total_ht END),0) s FROM docs d WHERE d.type IN ('facture','avoir') AND ${VAL} AND d.date>=?`).get(from).s);
  const mois = []; const start = new Date(); start.setUTCDate(1); start.setUTCMonth(start.getUTCMonth() - 11);
  const rows = db.prepare(`SELECT substr(d.date,1,7) mo, SUM(CASE d.type WHEN 'avoir' THEN -d.total_ht WHEN 'facture' THEN d.total_ht ELSE 0 END) v, SUM(CASE d.type WHEN 'achat_facture' THEN d.total_ht WHEN 'achat_avoir' THEN -d.total_ht ELSE 0 END) a
    FROM docs d WHERE d.type IN ('facture','avoir','achat_facture','achat_avoir') AND ${VAL} AND d.date>=? GROUP BY mo`).all(start.toISOString().slice(0, 7) + '-01');
  const map = Object.fromEntries(rows.map((r) => [r.mo, r]));
  for (let i = 0; i < 12; i++) { const k = new Date(start.getTime()); k.setUTCMonth(start.getUTCMonth() + i); const key = k.toISOString().slice(0, 7); mois.push({ mois: key, ventes: r2(map[key]?.v || 0), achats: r2(map[key]?.a || 0) }); }
  const pos = db.prepare(`SELECT t.id, t.nom, ROUND(${POS},2) p FROM tiers t WHERE t.actif=1`).all();
  const creances = r2(pos.filter((x) => x.p > 0).reduce((s, x) => s + x.p, 0)), dettes = r2(-pos.filter((x) => x.p < 0).reduce((s, x) => s + x.p, 0));
  const retard = db.prepare("SELECT COUNT(*) n, COALESCE(SUM(d.total_net - COALESCE((SELECT SUM(montant) FROM paiements WHERE doc_id=d.id),0)),0) s FROM docs d WHERE d.type='facture' AND d.statut='valide' AND d.echeance < ? AND d.total_net - COALESCE((SELECT SUM(montant) FROM paiements WHERE doc_id=d.id),0) > 0.004").get(today());
  const bas = db.prepare(`SELECT COUNT(*) n FROM articles a WHERE a.actif=1 AND a.type='produit' AND a.stock_min>0 AND ${STK}<=a.stock_min`).get().n;
  const top = db.prepare(`SELECT t.id, t.nom, SUM(CASE d.type WHEN 'avoir' THEN -d.total_ht ELSE d.total_ht END) v FROM docs d JOIN tiers t ON t.id=d.tiers_id WHERE d.type IN ('facture','avoir') AND ${VAL} AND d.date>=? GROUP BY t.id ORDER BY v DESC LIMIT 5`).all(y + '-01-01');
  const devisOuverts = db.prepare("SELECT COUNT(*) n, COALESCE(SUM(total_ttc),0) s FROM docs WHERE type='devis' AND statut='valide'").get();
  const aFacturer = db.prepare("SELECT COUNT(*) n FROM docs d WHERE d.type='bl' AND d.statut='valide' AND NOT EXISTS (SELECT 1 FROM docs f WHERE f.source_id=d.id AND f.type='facture' AND f.statut<>'annule')").get().n;
  const recents = docList({ limit: 8, type: 'facture,devis,bl,achat_facture,avoir' });
  return { ca_mois: r2(ca(m + '-01')), ca_annee: r2(ca(y + '-01-01')), creances, dettes, retard_n: retard.n, retard_montant: r2(retard.s), stock_bas: bas, mois, top: top.map((x) => ({ ...x, v: r2(x.v) })), devis_ouverts: devisOuverts.n, devis_montant: r2(devisOuverts.s), a_facturer: aFacturer, recents,
    nb_clients: db.prepare("SELECT COUNT(*) n FROM tiers WHERE actif=1 AND type IN ('client','les_deux')").get().n, nb_articles: db.prepare('SELECT COUNT(*) n FROM articles WHERE actif=1').get().n };
}
function rapVentes(annee) {
  const y = /^\d{4}$/.test(annee) ? annee : today().slice(0, 4);
  const rows = db.prepare(`SELECT substr(d.date,1,7) mo, SUM(CASE d.type WHEN 'avoir' THEN -d.total_ht ELSE d.total_ht END) ht, SUM(CASE d.type WHEN 'avoir' THEN -d.total_tva ELSE d.total_tva END) tva,
    SUM(CASE d.type WHEN 'avoir' THEN -d.total_ttc ELSE d.total_ttc END) ttc, SUM(CASE d.type WHEN 'facture' THEN d.timbre ELSE 0 END) timbre, SUM(CASE d.type WHEN 'facture' THEN 1 ELSE 0 END) n FROM docs d WHERE d.type IN ('facture','avoir') AND ${VAL} AND substr(d.date,1,4)=? GROUP BY mo ORDER BY mo`).all(y);
  const achats = db.prepare(`SELECT substr(d.date,1,7) mo, SUM(CASE d.type WHEN 'achat_avoir' THEN -d.total_ht ELSE d.total_ht END) ht FROM docs d WHERE d.type IN ('achat_facture','achat_avoir') AND ${VAL} AND substr(d.date,1,4)=? GROUP BY mo`).all(y);
  const am = Object.fromEntries(achats.map((r) => [r.mo, r.ht])); const rm = Object.fromEntries(rows.map((r) => [r.mo, r]));
  const out = []; for (let i = 1; i <= 12; i++) { const k = y + '-' + String(i).padStart(2, '0'); const r = rm[k] || {}; out.push({ mois: k, n: r.n || 0, ht: r2(r.ht || 0), tva: r2(r.tva || 0), ttc: r2(r.ttc || 0), timbre: r2(r.timbre || 0), achats_ht: r2(am[k] || 0) }); }
  return { annee: y, mois: out };
}
function rapTva(from, to) {
  from = validDate(from) ? from : today().slice(0, 7) + '-01'; to = validDate(to) ? to : today();
  const col = db.prepare(`SELECT l.tva t, SUM(CASE d.type WHEN 'avoir' THEN -l.total_ht ELSE l.total_ht END * (1 - d.remise_pct/100.0)) base FROM lignes l JOIN docs d ON d.id=l.doc_id WHERE d.type IN ('facture','avoir') AND ${VAL} AND d.date BETWEEN ? AND ? GROUP BY l.tva`).all(from, to);
  const ded = db.prepare(`SELECT l.tva t, SUM(CASE d.type WHEN 'achat_avoir' THEN -1 ELSE 1 END * l.total_ht * (1 - d.remise_pct/100.0)) base FROM lignes l JOIN docs d ON d.id=l.doc_id WHERE d.type IN ('achat_facture','achat_avoir') AND ${VAL} AND d.date BETWEEN ? AND ? GROUP BY l.tva`).all(from, to);
  const f = (rows) => rows.map((r) => ({ taux: r.t, base: r2(r.base), tva: r2(r.base * r.t / 100) })).sort((a, b) => b.taux - a.taux);
  const c = f(col), d = f(ded); const tc = r2(c.reduce((s, x) => s + x.tva, 0)), td = r2(d.reduce((s, x) => s + x.tva, 0));
  return { from, to, collectee: c, deductible: d, total_collectee: tc, total_deductible: td, a_payer: r2(tc - td) };
}
function rapCreances() {
  const now = today(); const rows = db.prepare(`SELECT d.id,d.numero,d.date,d.echeance,d.total_net,d.tiers_id,t.nom, d.total_net - COALESCE((SELECT SUM(montant) FROM paiements WHERE doc_id=d.id),0) AS reste
    FROM docs d JOIN tiers t ON t.id=d.tiers_id WHERE d.type='facture' AND d.statut='valide' AND d.total_net - COALESCE((SELECT SUM(montant) FROM paiements WHERE doc_id=d.id),0) > 0.004 ORDER BY d.echeance`).all();
  const bucket = (e) => { const j = Math.floor((Date.parse(now) - Date.parse(e || now)) / 864e5); return j <= 0 ? 'a_echoir' : j <= 30 ? 'j30' : j <= 60 ? 'j60' : 'j60p'; };
  const par = {}; for (const r of rows) { const p = par[r.tiers_id] = par[r.tiers_id] || { tiers_id: r.tiers_id, nom: r.nom, a_echoir: 0, j30: 0, j60: 0, j60p: 0, total: 0, n: 0 }; const b = bucket(r.echeance); p[b] = r2(p[b] + r.reste); p.total = r2(p.total + r.reste); p.n++; }
  for (const p of Object.values(par)) { const lr = db.prepare('SELECT date,niveau FROM relances WHERE tiers_id=? ORDER BY date DESC, id DESC LIMIT 1').get(p.tiers_id); p.derniere_relance = lr ? lr.date : ''; p.niveau = lr ? lr.niveau : 0; }
  const list = Object.values(par).sort((a, b) => b.total - a.total); const tot = { a_echoir: 0, j30: 0, j60: 0, j60p: 0, total: 0 };
  for (const p of list) for (const k of Object.keys(tot)) tot[k] = r2(tot[k] + p[k]);
  return { clients: list, total: tot, factures: rows.map((r) => ({ ...r, reste: r2(r.reste), retard: Math.max(0, Math.floor((Date.parse(now) - Date.parse(r.echeance || now)) / 864e5)) })) };
}
function rapTop(from, to) {
  from = validDate(from) ? from : today().slice(0, 4) + '-01-01'; to = validDate(to) ? to : today();
  const clients = db.prepare(`SELECT t.id, t.nom, COUNT(*) n, SUM(CASE d.type WHEN 'avoir' THEN -d.total_ht ELSE d.total_ht END) ht FROM docs d JOIN tiers t ON t.id=d.tiers_id WHERE d.type IN ('facture','avoir') AND ${VAL} AND d.date BETWEEN ? AND ? GROUP BY t.id ORDER BY ht DESC LIMIT 20`).all(from, to);
  const articles = db.prepare(`SELECT COALESCE(a.designation,l.designation) nom, SUM(CASE d.type WHEN 'avoir' THEN -l.qte ELSE l.qte END) qte, SUM(CASE d.type WHEN 'avoir' THEN -l.total_ht ELSE l.total_ht END) ht FROM lignes l JOIN docs d ON d.id=l.doc_id LEFT JOIN articles a ON a.id=l.article_id WHERE d.type IN ('facture','avoir') AND ${VAL} AND d.date BETWEEN ? AND ? GROUP BY COALESCE(l.article_id, l.designation) ORDER BY ht DESC LIMIT 20`).all(from, to);
  return { from, to, clients: clients.map((x) => ({ ...x, ht: r2(x.ht) })), articles: articles.map((x) => ({ ...x, ht: r2(x.ht), qte: r2(x.qte) })) };
}
function rapStock() {
  const rows = articleList({}).filter((a) => a.type === 'produit').map((a) => ({ id: a.id, code: a.code, designation: a.designation, categorie: a.categorie, unite: a.unite, stock: r2(a.stock), stock_min: a.stock_min, prix_achat: a.prix_achat, prix_vente: a.prix_vente, valeur_achat: r2(a.stock * a.prix_achat), valeur_vente: r2(a.stock * a.prix_vente), bas: a.stock_min > 0 && a.stock <= a.stock_min }));
  return { articles: rows, valeur_achat: r2(rows.reduce((s, x) => s + x.valeur_achat, 0)), valeur_vente: r2(rows.reduce((s, x) => s + x.valeur_vente, 0)) };
}
function rapTimbre(from, to) {
  from = validDate(from) ? from : today().slice(0, 4) + '-01-01'; to = validDate(to) ? to : today();
  const rows = db.prepare("SELECT d.id,d.numero,d.date,t.nom,d.total_ttc,d.timbre FROM docs d JOIN tiers t ON t.id=d.tiers_id WHERE d.type='facture' AND d.timbre>0 AND d.statut IN ('valide','accepte') AND d.date BETWEEN ? AND ? ORDER BY d.date").all(from, to);
  return { from, to, factures: rows, total: r2(rows.reduce((s, x) => s + x.timbre, 0)) };
}

// ---------- Relances clients, marges, journal des ventes ----------
function relanceAdd(b, user) {
  const t = db.prepare('SELECT id,nom FROM tiers WHERE id=?').get(Number(b.tiers_id)); if (!t) throw err('Client introuvable.');
  const niveau = [1, 2, 3].includes(Number(b.niveau)) ? Number(b.niveau) : 1; const canal = ['courrier', 'whatsapp', 'email', 'telephone'].includes(b.canal) ? b.canal : 'courrier';
  const id = Number(db.prepare('INSERT INTO relances(tiers_id,date,niveau,canal,montant,note,par) VALUES(?,?,?,?,?,?,?)').run(t.id, today(), niveau, canal, r2(num(b.montant)), str(b.note, 1000), user || '').lastInsertRowid);
  log(user, 'relance', t.nom + ' niveau ' + niveau + ' ' + canal); return { id };
}
function relancesList(tiersId) {
  return db.prepare('SELECT * FROM relances WHERE tiers_id=? ORDER BY date DESC, id DESC LIMIT 50').all(Number(tiersId));
}
function rapMarges(from, to) {
  from = validDate(from) ? from : today().slice(0, 4) + '-01-01'; to = validDate(to) ? to : today();
  const sg = "CASE d.type WHEN 'avoir' THEN -1 ELSE 1 END";
  const rows = db.prepare(`SELECT COALESCE(a.designation,l.designation) nom, SUM(${sg}*l.qte) qte, SUM(${sg}*l.total_ht) ca, SUM(${sg}*l.qte*COALESCE(a.prix_achat,0)) cout FROM lignes l JOIN docs d ON d.id=l.doc_id LEFT JOIN articles a ON a.id=l.article_id WHERE d.type IN ('facture','avoir') AND ${VAL} AND d.date BETWEEN ? AND ? GROUP BY COALESCE(l.article_id, 'x' || l.designation) ORDER BY ca DESC LIMIT 500`).all(from, to);
  const out = rows.map((r) => ({ nom: r.nom, qte: r2(r.qte), ca: r2(r.ca), cout: r2(r.cout), marge: r2(r.ca - r.cout), taux: r.ca ? r2((r.ca - r.cout) * 100 / r.ca) : 0 }));
  const tot = out.reduce((s, r) => ({ ca: s.ca + r.ca, cout: s.cout + r.cout }), { ca: 0, cout: 0 });
  return { from, to, articles: out, total: { ca: r2(tot.ca), cout: r2(tot.cout), marge: r2(tot.ca - tot.cout), taux: tot.ca ? r2((tot.ca - tot.cout) * 100 / tot.ca) : 0 } };
}
function rapJournal(from, to) {
  from = validDate(from) ? from : today().slice(0, 7) + '-01'; to = validDate(to) ? to : today();
  const sg = "CASE d.type WHEN 'avoir' THEN -1 ELSE 1 END";
  const rows = db.prepare(`SELECT d.id,d.type,d.numero,d.date,t.nom,t.ice,t.nif, ${sg}*d.total_ht ht, ${sg}*d.total_tva tva, d.timbre, ${sg}*d.total_net net FROM docs d JOIN tiers t ON t.id=d.tiers_id WHERE d.type IN ('facture','avoir') AND ${VAL} AND d.date BETWEEN ? AND ? ORDER BY d.date, d.numero`).all(from, to);
  const tot = rows.reduce((s, r) => ({ ht: s.ht + r.ht, tva: s.tva + r.tva, timbre: s.timbre + r.timbre, net: s.net + r.net }), { ht: 0, tva: 0, timbre: 0, net: 0 });
  return { from, to, docs: rows.map((r) => ({ ...r, ht: r2(r.ht), tva: r2(r.tva), net: r2(r.net) })), total: { ht: r2(tot.ht), tva: r2(tot.tva), timbre: r2(tot.timbre), net: r2(tot.net) } };
}

// ---------- Caisse (vente comptoir) ----------
function caisseTiers() { const t = db.prepare("SELECT id FROM tiers WHERE code='COMPTOIR'").get(); if (t) return t.id; return Number(db.prepare("INSERT INTO tiers(type,code,nom) VALUES('client','COMPTOIR','Client comptoir')").run().lastInsertRowid); }
function caisseVente(b, user) {
  return tx(() => {
    const src = Array.isArray(b.lignes) ? b.lignes : []; if (!src.length) throw err('Le ticket est vide.');
    const lignes = src.map((l) => { const a = db.prepare('SELECT * FROM articles WHERE id=? AND actif=1').get(+l.article_id); if (!a) throw err('Article introuvable.'); const q = num(l.qte); if (!(q > 0)) throw err('Quantité invalide.'); return { article_id: a.id, designation: a.designation, qte: q, unite: a.unite, pu: a.prix_vente, remise_pct: Math.min(100, Math.max(0, num(l.remise_pct))), tva: a.tva }; });
    const mode = MODES.includes(b.mode) ? b.mode : 'especes';
    const id = docSave({ type: 'facture', tiers_id: caisseTiers(), date: today(), mode_reglement: mode, reference: 'Caisse', lignes }, null, user);
    const numero = docValider(id, user); const d = docGet(id);
    const recu = mode === 'especes' && b.recu !== undefined && b.recu !== '' ? num(b.recu) : d.total_net;
    if (recu < d.total_net - 0.004) throw err('Montant reçu insuffisant.');
    paiementAdd(id, { montant: d.total_net, mode, date: today() }, user);
    return { id, numero, total: d.total_net, recu: r2(recu), rendu: r2(Math.max(0, recu - d.total_net)), mode };
  });
}
function caisseJour(date) {
  const j = validDate(date) ? date : today();
  const tk = db.prepare("SELECT d.id,d.numero,d.total_net,d.mode_reglement mode,d.cree FROM docs d WHERE d.type='facture' AND d.reference='Caisse' AND d.statut='valide' AND d.date=? ORDER BY d.id DESC").all(j);
  const par = {}; let total = 0; for (const t of tk) { par[t.mode || 'especes'] = r2((par[t.mode || 'especes'] || 0) + t.total_net); total = r2(total + t.total_net); }
  return { date: j, n: tk.length, total, par, tickets: tk.slice(0, 30) };
}
module.exports = { caisseVente, caisseJour, TYPES, CONVERT, MODES, err, today, pays, tiersSave, tiersDelete, tiersList, tiersGet, releve, articleSave, articleDelete, articleList, depotsList, depotSave, stockDepots, stockTransfert, stockAjust, mouvements, stockOf, categorieId,
  docSave, docGet, docList, docValider, docSupprimer, docStatut, docConvertir, docDupliquer, paiementAdd, paiementDelete, paiementAvance, paiementsList, chequeModeles, chequeModelesSave, dashboard, rapVentes, rapTva, rapCreances, rapTop, rapStock, rapTimbre, relanceAdd, relancesList, rapMarges, rapJournal };

});
__gcDef("./demo",function(module,exports,require,__dirname,__filename){// Donnees fictives (demonstration). Aucune donnee reelle. Utilisees pour l'essai en ligne et la demo locale.
const db = require('./db'), core = require('./core'), auth = require('./auth');
const { setParam, getParam, tx } = db;
function rng(seed) { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }
const iso = (d) => d.toISOString().slice(0, 10);
const addDays = (d, n) => { const x = new Date(d.getTime()); x.setUTCDate(x.getUTCDate() + n); return x; };
const NOMS = {
  DZ: { clients: ['SARL Batna Équipements', 'EURL Aurès Distribution', 'Quincaillerie El Wafa', 'SARL Tassili Négoce', 'Ets Benali Frères', 'SPA Sétif Matériaux', 'EURL Chaouia Pro', 'Librairie Ibn Khaldoun', 'SARL Oasis Services', 'Ets Kherfi & Fils', 'Supérette El Baraka', 'Clinique Les Cèdres', 'SARL Djurdjura Bâtiment', 'Pharmacie Centrale Constantine'],
    fournisseurs: ['SPA Import Alger', 'SARL Grossiste Oran', 'Ets Maghreb Fournitures', 'EURL Sahara Papeterie', 'SARL TechPlus Algérie', 'Ets Hamdani Emballages'], villes: ['Batna', 'Alger', 'Oran', 'Sétif', 'Constantine', 'Annaba', 'Blida'], societe: 'Société Atlas Distribution (démo)', tel: '0550 00 00 00' },
  MA: { clients: ['Société Atlas Bâtiment', 'Quincaillerie Al Amal', 'Ets Bennani & Fils', 'SARL Rif Distribution', 'Librairie Al Massira', 'Pharmacie Al Madina', 'SARL Souss Négoce', 'Clinique Anfa', 'Supermarché Chaabi', 'SARL Oriental Services', 'Ets Tazi Frères', 'SARL Tanger Équipements', 'Café Restaurant La Plage', 'Cabinet Idrissi'],
    fournisseurs: ['SARL Import Casablanca', 'Ets Grossiste Fès', 'SARL Maroc Fournitures', 'Papeterie Centrale', 'SARL TechMaroc', 'Ets Emballages Nord'], villes: ['Oujda', 'Casablanca', 'Rabat', 'Fès', 'Tanger', 'Marrakech', 'Agadir'], societe: 'Société Atlas Distribution (démo)', tel: '0600 00 00 00' }
};
const ARTS = [
  ['Ramette papier A4 80g', 'Papeterie', 'ramette', 520, 690, 'p'], ['Stylo bille bleu (boîte 50)', 'Papeterie', 'boîte', 450, 620, 'p'], ['Classeur à levier', 'Papeterie', 'u', 180, 260, 'p'], ['Agrafeuse bureau', 'Papeterie', 'u', 350, 490, 'p'], ['Cahier 200 pages', 'Papeterie', 'u', 90, 140, 'p'], ['Marqueur permanent', 'Papeterie', 'u', 60, 95, 'p'], ['Enveloppes A4 (x100)', 'Papeterie', 'paquet', 700, 950, 'p'], ['Toner imprimante noir', 'Informatique', 'u', 5200, 6900, 'p'],
  ['Clé USB 32 Go', 'Informatique', 'u', 650, 950, 'p'], ['Souris sans fil', 'Informatique', 'u', 800, 1200, 'p'], ['Clavier USB', 'Informatique', 'u', 900, 1350, 'p'], ['Câble HDMI 2 m', 'Informatique', 'u', 350, 550, 'p'], ['Multiprise 5 prises', 'Informatique', 'u', 700, 1050, 'p'], ['Ecran 22 pouces', 'Informatique', 'u', 16500, 21500, 'p'], ['Onduleur 650 VA', 'Informatique', 'u', 9500, 12900, 'p'],
  ['Chaise de bureau', 'Mobilier', 'u', 7800, 10500, 'p'], ['Bureau 120 cm', 'Mobilier', 'u', 14500, 19500, 'p'], ['Armoire métallique', 'Mobilier', 'u', 22000, 29500, 'p'], ['Lampe de bureau LED', 'Mobilier', 'u', 1300, 1900, 'p'], ['Étagère 4 niveaux', 'Mobilier', 'u', 6200, 8500, 'p'],
  ['Gants de travail', 'Hygiène & sécurité', 'paire', 120, 190, 'p'], ['Casque de chantier', 'Hygiène & sécurité', 'u', 450, 690, 'p'], ['Extincteur 6 kg', 'Hygiène & sécurité', 'u', 6200, 8200, 'p'], ['Gel hydroalcoolique 5 L', 'Hygiène & sécurité', 'bidon', 1500, 2100, 'p'], ['Masques (boîte 50)', 'Hygiène & sécurité', 'boîte', 300, 450, 'p'],
  ['Installation poste de travail', 'Services', 'forfait', 0, 3500, 's'], ['Maintenance mensuelle', 'Services', 'mois', 0, 6000, 's'], ['Livraison', 'Services', 'forfait', 0, 800, 's'], ['Formation utilisateurs (demi-journée)', 'Services', 'séance', 0, 9000, 's']
];
function societe(pays) {
  setParam('societe', { nom: NOMS[pays].societe, forme: 'SARL', adresse: '12 rue des Entrepreneurs', ville: NOMS[pays].villes[0], tel: NOMS[pays].tel, email: 'contact@exemple.test',
    ...(pays === 'DZ' ? { rc: '00 B 0000000', nif: '000000000000000', nis: '000000000000000', ai: '00000000000' } : { rc: '00000', ice: '000000000000000', if_: '00000000', patente: '00000000', cnss: '0000000' }), banque: 'Banque (démo)', rib: '000 00000 00000000000 00' });
}
function setup() {
  const pays = process.env.GC_PAYS === 'MA' ? 'MA' : 'DZ';
  tx(() => {
    setParam('pays', pays); setParam('timbre_actif', true); societe(pays);
    db.prepare("INSERT INTO users(login,nom,role,pass_hash) VALUES('admin','Administrateur','admin',?)").run(auth.hashPassword(process.env.GC_DEMO_PASS || 'Demo2026gc'));
  });
  load('admin');
}
function load(user) {
  const pays = core.pays(), N = NOMS[pays], R = rng(20261207); const rnd = (a, b) => a + Math.floor(R() * (b - a + 1)); const pick = (l) => l[Math.floor(R() * l.length)];
  const TV = pays === 'DZ' ? [19, 9, 0] : [20, 10, 0]; const tvaDef = TV[0];
  const todayD = new Date(core.today() + 'T00:00:00Z');
  tx(() => {
    const clients = [], fours = [];
    N.clients.forEach((nom, i) => clients.push(core.tiersSave({ type: 'client', nom, contact: pick(['M. Amrani', 'Mme Haddad', 'M. Bouzid', 'Mme Idrissi', 'M. Slimani']), tel: '0' + rnd(5, 7) + rnd(10, 99) + ' ' + rnd(10, 99) + ' ' + rnd(10, 99) + ' ' + rnd(10, 99), ville: pick(N.villes), adresse: rnd(1, 120) + ' rue Principale', email: 'contact' + (i + 1) + '@exemple.test',
      ...(pays === 'DZ' ? { nif: '0' + rnd(10 ** 13, 10 ** 14 - 1), rc: rnd(10, 40) + ' B ' + rnd(1000000, 9999999) } : { ice: '00' + rnd(10 ** 12, 10 ** 13 - 1), if_: String(rnd(1000000, 9999999)) }), plafond: i % 4 === 0 ? 500000 : 0 }, null, user)));
    N.fournisseurs.forEach((nom, i) => fours.push(core.tiersSave({ type: 'fournisseur', nom, ville: pick(N.villes), tel: '0' + rnd(5, 7) + rnd(10, 99) + ' ' + rnd(10, 99) + ' ' + rnd(10, 99) + ' ' + rnd(10, 99), email: 'vente' + (i + 1) + '@exemple.test' }, null, user)));
    const arts = ARTS.map((a, i) => ({ id: core.articleSave({ code: 'A' + String(i + 1).padStart(4, '0'), designation: a[0], categorie: a[1], unite: a[2], prix_achat: a[3], prix_vente: a[4], type: a[5] === 's' ? 'service' : 'produit', tva: tvaDef, stock_min: a[5] === 'p' ? rnd(3, 10) : 0 }, null, user), a }));
    const prods = arts.filter((x) => x.a[5] === 'p'), servs = arts.filter((x) => x.a[5] === 's');
    const mk = (type, tiers, date, lignes, extra) => { const id = core.docSave({ type, tiers_id: tiers, date: iso(date), lignes, ...(extra || {}) }, null, user); core.docValider(id, user); return id; };
    const L = (a, q, remise) => ({ article_id: a.id, designation: a.a[0], qte: q, unite: a.a[2], pu: a.a[5] === 's' ? a.a[4] : a.a[4], remise_pct: remise || 0, tva: tvaDef });
    // Achats: gros approvisionnement il y a 11 mois, puis reapprovisionnements
    const start = addDays(todayD, -330);
    fours.forEach((f, i) => { const part = prods.filter((_, k) => k % fours.length === i); if (!part.length) return;
      const id = mk('achat_facture', f, addDays(start, i), part.map((a) => ({ article_id: a.id, designation: a.a[0], qte: rnd(40, 90), unite: a.a[2], pu: a.a[3], remise_pct: 0, tva: tvaDef })), { mode_reglement: 'virement' });
      const d = core.docGet(id); core.paiementAdd(id, { montant: d.total_net, mode: 'virement', date: iso(addDays(start, i + 20)), reference: 'VIR-' + rnd(1000, 9999) }, user); });
    for (const off of [120, 200, 270]) { const f = fours[off % fours.length]; const part = prods.filter((_, k) => k % 3 === (off % 3)).slice(0, 6);
      const id = mk('achat_facture', f, addDays(start, off), part.map((a) => ({ article_id: a.id, designation: a.a[0], qte: rnd(15, 40), unite: a.a[2], pu: a.a[3], remise_pct: 0, tva: tvaDef })), { mode_reglement: 'cheque' });
      if (off < 270) core.paiementAdd(id, { montant: core.docGet(id).total_net, mode: 'cheque', date: iso(addDays(start, off + 25)), reference: 'CHQ-' + rnd(100000, 999999) }, user); }
    // Ventes sur 11 mois
    const nVentes = 70; let lastBL = null;
    for (let k = 0; k < nVentes; k++) {
      const date = addDays(start, 20 + Math.floor(k * (310 / nVentes)) + rnd(0, 3)); if (date > addDays(todayD, -1)) continue;
      const c = pick(clients); const nl = rnd(1, 4); const used = new Set(); const lignes = [];
      for (let j = 0; j < nl; j++) { const a = pick(R() < 0.8 ? prods : servs); if (used.has(a.id)) continue; used.add(a.id); lignes.push(L(a, a.a[5] === 's' ? rnd(1, 3) : rnd(1, 8), R() < 0.2 ? 5 : 0)); }
      if (!lignes.length) continue;
      const kind = k % 5; const cash = pays === 'DZ' && R() < 0.25 ? 'especes' : pick(['virement', 'cheque', 'virement']);
      try {
        if (kind === 0) { const dv = mk('devis', c, date, lignes); const cv = core.docConvertir(dv, 'facture', user, iso(date)); core.docValider(cv, user); payOrNot(cv, date); }
        else if (kind === 1) { const bl = mk('bl', c, date, lignes); const fa = core.docConvertir(bl, 'facture', user, iso(date)); core.docValider(fa, user); payOrNot(fa, date); lastBL = bl; }
        else { const f = mk('facture', c, date, lignes, { mode_reglement: cash }); payOrNot(f, date); }
      } catch (e) { /* stock insuffisant: on ignore cette vente de demo */ }
    }
    function payOrNot(id, date) {
      const d = core.docGet(id); const age = Math.floor((todayD - Date.parse(d.date + 'T00:00:00Z')) / 864e5); const r = R();
      if (age < 20 && r < 0.6) return; // recentes: laisse impayees
      if (r < 0.12) return; // quelques impayees anciennes
      const mode = d.mode_reglement || pick(['virement', 'cheque']); const part = r < 0.25 ? Math.round(d.total_net * 0.5) : d.total_net;
      const pd = addDays(new Date(d.date + 'T00:00:00Z'), rnd(2, 30)); core.paiementAdd(id, { montant: part, mode: MODES(mode), date: iso(pd > todayD ? todayD : pd), reference: mode === 'cheque' ? 'CHQ-' + rnd(100000, 999999) : '' }, user);
    }
    function MODES(m) { return core.MODES.includes(m) ? m : 'virement'; }
    // Quelques brouillons et documents en cours
    const c0 = clients[0]; const a1 = prods[0], a2 = prods[7];
    mk('devis', c0, addDays(todayD, -3), [L(a1, 20), L(a2, 2)]); mk('devis', clients[3], addDays(todayD, -1), [L(prods[13], 4), L(servs[0], 4)]); mk('commande', clients[5], addDays(todayD, -2), [L(prods[15], 6)]);
    core.docSave({ type: 'facture', tiers_id: clients[2], date: iso(todayD), lignes: [L(prods[3], 3)] }, null, user);
    mk('bl', clients[6], addDays(todayD, -1), [L(prods[9], 5), L(prods[10], 5)]);
    mk('achat_commande', fours[0], addDays(todayD, -4), [{ article_id: prods[0].id, designation: prods[0].a[0], qte: 100, unite: 'ramette', pu: prods[0].a[3], remise_pct: 0, tva: tvaDef }]);
    // Stock sous le seuil
    const bas = prods[5]; const s = core.stockOf(bas.id); if (s > 2) core.stockAjust({ article_id: bas.id, qte: -(s - 2), note: 'Inventaire (démo)' }, user);
    const d2 = core.depotSave({ nom: pays === 'DZ' ? 'Dépôt Alger' : 'Dépôt Casablanca', adresse: pays === 'DZ' ? 'Zone industrielle, Alger' : 'Quartier industriel, Casablanca' }, null, user);
    arts.forEach((x, k) => { if (x.a[5] === 'p') db.prepare('UPDATE articles SET code_barre=? WHERE id=?').run((pays === 'DZ' ? '613' : '611') + String(1000000 + k * 37).padStart(9, '0') + '0', x.id); });
    prods.slice(0, 8).forEach((x, k) => { const s2 = core.stockOf(x.id); const q = Math.floor(s2 / 3); if (q > 0) core.stockTransfert({ article_id: x.id, de: 1, vers: d2, qte: q, note: 'réapprovisionnement (démo)' }, user); });
  });
  db.prepare("INSERT INTO journal(user_login,action,detail) VALUES(?,?,?)").run(user, 'demo.charger', 'données fictives');
}
module.exports = { setup, load, societe };

});
__gcDef("./licence",function(module,exports,require,__dirname,__filename){// Licence GC CONNECT: cle signee Ed25519, la cle publique seule est dans l'application.
// Format: GCL1.<donnees JSON base64url>.<signature base64url>   donnees = {client, expire:"AAAA-MM-JJ", machine?:"XXXX-XXXX-XXXX"}
// Sans cle: essai de 48 h a partir du premier lancement. Ensuite l'application est BLOQUEE jusqu'a la saisie d'une cle valide.
const crypto = require('node:crypto');
const db = require('./db');
const PUB = process.env.GC_LIC_PUB || `-----BEGIN PUBLIC KEY-----
MCowBQYDK2VwAyEA8RlWfx49+UVkycGE9prpIVt+4hGnyBQ7dC4FeDZ+u1Y=
-----END PUBLIC KEY-----`;
const ESSAI_MS = 48 * 3600 * 1000;
const sys = () => { try { return { fs: require('node:fs'), os: require('node:os'), path: require('node:path') }; } catch { return null; } };
function machineId() {
  const s = sys(); if (!s) return '';
  const t = [s.os.hostname(), s.os.platform(), s.os.userInfo().username].join('|');
  return crypto.createHash('sha256').update(t).digest('hex').slice(0, 12).toUpperCase().match(/.{4}/g).join('-');
}
function verify(key) {
  try {
    const [tag, d, sig] = String(key || '').trim().split('.');
    if (tag !== 'GCL1' || !d || !sig) return { ok: false, erreur: 'Format de clé invalide.' };
    if (!crypto.verify(null, Buffer.from(d, 'base64url'), PUB, Buffer.from(sig, 'base64url'))) return { ok: false, erreur: 'Clé non reconnue (signature invalide).' };
    const p = JSON.parse(Buffer.from(d, 'base64url').toString('utf8'));
    if (!/^\d{4}-\d{2}-\d{2}$/.test(p.expire || '')) return { ok: false, erreur: 'Clé illisible (date).' };
    if (p.machine && p.machine !== machineId()) return { ok: false, erreur: 'Cette clé est réservée à un autre ordinateur.' };
    return { ok: true, payload: p };
  } catch { return { ok: false, erreur: 'Clé illisible.' }; }
}
// Debut de l'essai: memorise a plusieurs endroits (base, dossier data, profil utilisateur). On garde la date la plus ancienne.
function stores() {
  const s = sys(); if (!s) return [];
  const l = [s.path.join(db.DIR, '.gc-etat.json')];
  const b = process.env.APPDATA || process.env.PROGRAMDATA || (s.os.homedir() && s.path.join(s.os.homedir(), '.config'));
  if (b) l.push(s.path.join(b, 'GCConnect', 'etat.json'));
  return l;
}
function readState() {
  const s = sys(); const all = [];
  const p = db.getParam('gc_etat', null); if (p && p.t0) all.push(p);
  for (const f of stores()) { try { const j = JSON.parse(s.fs.readFileSync(f, 'utf8')); if (j && j.t0) all.push(j); } catch {} }
  if (!all.length) return null;
  return { t0: Math.min(...all.map((x) => +x.t0 || Infinity)), max: Math.max(...all.map((x) => +x.max || 0)) };
}
function writeState(st) {
  const s = sys(); db.setParam('gc_etat', st);
  for (const f of stores()) { try { s.fs.mkdirSync(s.path.dirname(f), { recursive: true }); s.fs.writeFileSync(f, JSON.stringify(st)); } catch {} }
}
function statut() {
  if (process.env.GC_NOLIC === '1' || (typeof window !== 'undefined')) return { etat: 'libre', bloque: false };
  const now = Date.now(); let st = readState(); const neuf = !st; if (!st) st = { t0: now, max: now };
  const recul = now < st.max - 3600e3; // horloge reculee: l'essai ne repart pas
  if (neuf || now - st.max > 60e3) { st.max = Math.max(st.max, now); writeState(st); }
  const k = db.getParam('gc_licence', null);
  if (k) {
    const v = verify(k);
    if (v.ok) {
      const fin = Date.parse(v.payload.expire + 'T23:59:59Z');
      if (!recul && now <= fin) return { etat: 'licence', bloque: false, client: v.payload.client || '', expire: v.payload.expire };
      return { etat: 'licence_expiree', bloque: true, client: v.payload.client || '', expire: v.payload.expire, machine: machineId() };
    }
  }
  const reste = st.t0 + ESSAI_MS - now;
  if (!recul && reste > 0) return { etat: 'essai', bloque: false, reste_h: Math.max(1, Math.ceil(reste / 3600e3)), fin: new Date(st.t0 + ESSAI_MS).toISOString() };
  return { etat: 'essai_termine', bloque: true, machine: machineId() };
}
function activer(key) {
  const v = verify(key); if (!v.ok) { const e = new Error(v.erreur); e.status = 400; throw e; }
  if (Date.parse(v.payload.expire + 'T23:59:59Z') < Date.now()) { const e = new Error('Cette clé est expirée (' + v.payload.expire + ').'); e.status = 400; throw e; }
  db.setParam('gc_licence', String(key).trim()); return statut();
}
module.exports = { statut, activer, verify, machineId };

});
__gcDef("./package.json",function(module,exports,require,__dirname,__filename){module.exports={"version":"0.8.0"};
});
__gcDef("./update",function(module,exports,require,__dirname,__filename){module.exports={check(){throw new Error("Non disponible dans la démonstration en ligne.")},apply(){throw new Error("Non disponible dans la démonstration en ligne.")}};
});
__gcDef("./public/calc",function(module,exports,require,__dirname,__filename){// Calculs communs (serveur et navigateur): pays, TVA, totaux, timbre, montant en lettres.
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

});
