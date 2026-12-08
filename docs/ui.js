// GC_Connect: utilitaires interface (dialogues stylés, api, routeur, mise en page). Aucun dialogue natif du navigateur.
'use strict';
const S = { user: null, params: null, version: '', route: '' };
const $ = (s, r) => (r || document).querySelector(s), $$ = (s, r) => [...(r || document).querySelectorAll(s)];
const esc = (v) => String(v == null ? '' : v).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const money = (n) => GC.fmt(n || 0);
const cur = () => (GC.PAYS[S.params.pays] || GC.PAYS.DZ).symbole;
const dfr = (d) => (d && /^\d{4}-\d{2}-\d{2}/.test(d) ? d.slice(8, 10) + '/' + d.slice(5, 7) + '/' + d.slice(0, 4) : '');
const today = () => new Date().toISOString().slice(0, 10);
const ICO = {
  search: 'M11 4a7 7 0 100 14 7 7 0 000-14zM21 21l-5-5', home: 'M3 11l9-8 9 8M5 10v10h5v-6h4v6h5V10', file: 'M6 3h9l4 4v14H6zM14 3v5h5M9 13h7M9 17h7', users: 'M16 11a4 4 0 100-8 4 4 0 000 8zM3 21v-1a6 6 0 0112 0v1M17 14a5 5 0 014 5v2',
  box: 'M3 7l9-4 9 4v10l-9 4-9-4zM3 7l9 4 9-4M12 11v10', truck: 'M2 6h11v10H2zM13 9h5l3 3v4h-8M6 19a2 2 0 100-4 2 2 0 000 4zM17 19a2 2 0 100-4 2 2 0 000 4z',
  cart: 'M3 4h3l2 11h10l2-8H7M9 20a1 1 0 100-2 1 1 0 000 2zM17 20a1 1 0 100-2 1 1 0 000 2z', money: 'M3 6h18v12H3zM12 15a3 3 0 100-6 3 3 0 000 6z', chart: 'M4 20V10M10 20V4M16 20v-8M22 20H2',
  gear: 'M12 15a3 3 0 100-6 3 3 0 000 6zM19 12a7 7 0 00-.1-1.2l2-1.5-2-3.4-2.3 1a7 7 0 00-2-1.2L14.2 3h-4l-.4 2.7a7 7 0 00-2 1.2l-2.3-1-2 3.4 2 1.5a7 7 0 000 2.4l-2 1.5 2 3.4 2.3-1a7 7 0 002 1.2l.4 2.7h4l.4-2.7a7 7 0 002-1.2l2.3 1 2-3.4-2-1.5c.1-.4.1-.8.1-1.2z',
  plus: 'M12 5v14M5 12h14', bell: 'M6 9a6 6 0 0112 0c0 6 2 7 2 8H4c0-1 2-2 2-8zM10 21a2 2 0 004 0', chev: 'M6 9l6 6 6-6', left: 'M15 6l-6 6 6 6', folder: 'M3 6h6l2 2h10v11H3z', dots: 'M5 12h.01M12 12h.01M19 12h.01', user: 'M12 12a4 4 0 100-8 4 4 0 000 8zM4 21a8 8 0 0116 0', print: 'M7 9V3h10v6M6 17H4v-6h16v6h-2M7 14h10v7H7z', check: 'M5 12l5 5 9-10', x: 'M6 6l12 12M18 6L6 18', down: 'M12 4v12M6 11l6 6 6-6M4 20h16', edit: 'M4 20h4L19 9l-4-4L4 16zM13 7l4 4',
  out: 'M10 4H4v16h6M15 8l5 4-5 4M20 12H9', alert: 'M12 3l10 18H2zM12 10v5M12 18v.5', clock: 'M12 21a9 9 0 100-18 9 9 0 000 18zM12 7v5l3 2', eye: 'M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12zM12 15a3 3 0 100-6 3 3 0 000 6z', arrow: 'M5 12h14M13 6l6 6-6 6', book: 'M5 4h12a2 2 0 012 2v14H7a2 2 0 01-2-2zM5 18a2 2 0 012-2h12'
};
const ico = (n) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="${ICO[n] || ''}"/></svg>`;

async function api(method, url, body) {
  const o = { method, headers: { 'x-gc': '1' }, credentials: 'same-origin' };
  if (body !== undefined) { o.headers['content-type'] = 'application/json'; o.body = JSON.stringify(body); }
  let r; try { r = await fetch(url, o); } catch (e) { throw new Error('Serveur injoignable. Vérifiez que l\'application est ouverte.'); }
  let j = null; try { j = await r.json(); } catch (e) {}
  if (r.status === 401 && !url.startsWith('/auth/')) { S.user = null; showLogin(); throw Object.assign(new Error('Session expirée.'), { silent: true }); }
  if (!r.ok) throw new Error((j && j.erreur) || 'Erreur ' + r.status);
  return j;
}
const GET = (u) => api('GET', u), POST = (u, b) => api('POST', u, b || {}), PUT = (u, b) => api('PUT', u, b || {}), DEL = (u) => api('DELETE', u);
const qs = (o) => Object.entries(o).filter(([, v]) => v !== '' && v != null).map(([k, v]) => k + '=' + encodeURIComponent(v)).join('&');

// ---- Fenêtres de l'application (aucun confirm/alert/prompt natif)
function ntf(msg, err) { let t = $('.toast'); if (!t) { t = document.createElement('div'); t.className = 'toast'; document.body.appendChild(t); } Array.from(t.children).forEach((c) => { if (c.textContent === msg) c.remove(); }); const d = document.createElement('div'); if (err) d.className = 'e'; d.textContent = msg; t.appendChild(d); setTimeout(() => d.remove(), err ? 6000 : 3200); }
const fail = (e) => { if (!e.silent) ntf(e.message || String(e), true); };
function appDlg({ title, html, buttons, width, onOpen }) {
  return new Promise((ok) => {
    const m = document.createElement('div'); m.className = 'mdl';
    m.innerHTML = `<div class="mbox" role="dialog" style="--mw:${width || 520}px"><div class="mh"><h2>${esc(title || '')}</h2><button class="btn sm" data-x title="Fermer">${ico('x')}</button></div><div class="mb">${html || ''}</div><div class="mf"></div></div>`;
    const done = (v) => { document.removeEventListener('keydown', key); m.remove(); ok(v); };
    const key = (e) => { if (e.key === 'Escape') done(undefined); };
    document.addEventListener('keydown', key);
    const mf = $('.mf', m);
    (buttons || [{ t: 'Fermer', v: true }]).forEach((b) => { const x = document.createElement('button'); x.className = 'btn' + (b.pri ? ' pri' : '') + (b.bad ? ' bad' : ''); x.textContent = b.t; x.onclick = async () => { if (b.fn) { x.disabled = true; try { const r = await b.fn(m); if (r === false) { x.disabled = false; return; } done(r === undefined ? b.v : r); } catch (e) { x.disabled = false; fail(e); } } else done(b.v); }; mf.appendChild(x); });
    $('[data-x]', m).onclick = () => done(undefined);
    m.addEventListener('mousedown', (e) => { if (e.target === m) m._down = true; }); m.addEventListener('mouseup', (e) => { if (e.target === m && m._down) done(undefined); m._down = false; });
    document.body.appendChild(m); if (onOpen) onOpen(m); const f = $('input:not([type=hidden]),select,textarea', m); if (f && !f.readOnly) f.focus();
  });
}
const cfm = (msg, { ok = 'Confirmer', danger, title } = {}) => appDlg({ title: title || 'Confirmation', html: `<p style="margin:0;white-space:pre-line">${esc(msg)}</p>`, buttons: [{ t: 'Annuler', v: false }, { t: ok, v: true, pri: !danger, bad: danger }], width: 440 }).then((v) => !!v);
const info = (msg, title) => appDlg({ title: title || 'Information', html: `<p style="margin:0;white-space:pre-line">${esc(msg)}</p>`, width: 440 });
// Formulaire modal: fields = [{k,l,t,w,opts,req,v}] ; retourne les valeurs ou undefined
function formDlg({ title, fields, values, width, ok, extra, onOpen }) {
  const html = '<div class="frm">' + fields.map((f) => {
    if (f.h) return `<h3>${esc(f.h)}</h3>`;
    const v = values && values[f.k] != null ? values[f.k] : (f.v != null ? f.v : ''); const cls = f.w ? ' ' + f.w : ''; let inp;
    if (f.t === 'select') inp = `<select name="${f.k}">${f.opts.map((o) => { const [val, lab] = Array.isArray(o) ? o : [o, o]; return `<option value="${esc(val)}"${String(val) === String(v) ? ' selected' : ''}>${esc(lab)}</option>`; }).join('')}</select>`;
    else if (f.t === 'textarea') inp = `<textarea name="${f.k}" rows="3">${esc(v)}</textarea>`;
    else if (f.t === 'check') inp = `<input type="checkbox" name="${f.k}" ${v ? 'checked' : ''} style="width:18px;height:18px">`;
    else inp = `<input name="${f.k}" type="${f.t || 'text'}" value="${esc(v)}" ${f.ph ? `placeholder="${esc(f.ph)}"` : ''} ${f.step ? `step="${f.step}"` : ''} ${f.ro ? 'readonly' : ''} autocomplete="off">`;
    return `<label class="${cls.trim()}">${esc(f.l)}${f.req ? ' *' : ''}${inp}</label>`;
  }).join('') + '</div>' + (extra || '');
  return appDlg({ title, html, width: width || 620, onOpen, buttons: [{ t: 'Annuler', v: undefined }, { t: ok || 'Enregistrer', pri: true, fn: (m) => {
    const o = {}; for (const f of fields) { if (f.h) continue; const el = $(`[name="${f.k}"]`, m); if (!el) continue; o[f.k] = f.t === 'check' ? el.checked : f.t === 'number' ? (el.value === '' ? '' : Number(el.value)) : el.value.trim(); if (f.req && (o[f.k] === '' || o[f.k] == null)) { el.focus(); throw new Error('Champ obligatoire: ' + f.l); } }
    return o; } }] });
}

// ---- Routeur
const pages = {}; let navSeq = 0;
function go(h) { if (location.hash === '#' + h) route(); else location.hash = h; }
async function route() {
  if (!S.user) return; const h = location.hash.replace(/^#/, '') || '/'; S.route = h; const seq = ++navSeq;
  const [p, ...rest] = h.split('/').filter(Boolean); const key = p || 'accueil'; const view = $('#view'); const fn = pages[key] || pages.accueil;
  view.innerHTML = '<div class="empty">Chargement…</div>';
  try { const out = await fn(rest); if (seq !== navSeq) return; if (typeof out === 'string') view.innerHTML = out; else if (out) { view.innerHTML = out.html; if (out.bind) out.bind(view); } }
  catch (e) { if (seq === navSeq && !e.silent) view.innerHTML = `<div class="note">${esc(e.message)}</div>`; }
}
function setTop(title, actsHtml, nav) { $('#ttl').textContent = title; $('#acts').innerHTML = actsHtml || ''; S.nav = nav; $$('.side a[data-r]').forEach((a) => a.classList.toggle('on', a.dataset.r === nav)); const on = $('.side a[data-r].on'); if (on && !document.body.classList.contains('sc')) { const g = on.closest('.sg'); if (g) { S.open = S.open || {}; $$('.sg').forEach((x) => x.classList.toggle('open', x === g || !!S.open[x.dataset.g])); S.open[g.dataset.g] = true; } } document.title = title + ' · GC CONNECT'; refreshAlerts(); }
window.addEventListener('hashchange', route);

// ---- Mise en page
const MENU = [
  ['', [['accueil', 'Tableau de bord', 'home', '#/']]],
  ['Ventes', [['devis', 'Devis', 'file', '#/docs/devis', 'ventes'], ['commande', 'Commandes clients', 'file', '#/docs/commande', 'ventes'], ['bl', 'Bons de livraison', 'truck', '#/docs/bl', 'ventes'], ['facture', 'Factures', 'money', '#/docs/facture', 'ventes'], ['avoir', 'Avoirs', 'file', '#/docs/avoir', 'ventes'], ['caisse', 'Caisse', 'cart', '#/caisse', 'ventes']]],
  ['Achats', [['achat_commande', 'Commandes fournisseurs', 'cart', '#/docs/achat_commande', 'achats'], ['achat_reception', 'Réceptions', 'truck', '#/docs/achat_reception', 'achats'], ['achat_facture', 'Factures fournisseurs', 'money', '#/docs/achat_facture', 'achats'], ['achat_avoir', 'Avoirs fournisseurs', 'money', '#/docs/achat_avoir', 'achats']]],
  ['Tiers', [['clients', 'Clients', 'users', '#/tiers/client', 'tiers'], ['fournisseurs', 'Fournisseurs', 'users', '#/tiers/fournisseur', 'tiers']]],
  ['Stock', [['articles', 'Articles', 'box', '#/articles', 'articles'], ['stock', 'Stock', 'box', '#/stock', 'stock'], ['depots', 'Dépôts', 'box', '#/depots', 'stock']]],
  ['Trésorerie', [['reglements', 'Règlements', 'money', '#/reglements', 'paiements'], ['creances', 'Créances clients', 'clock', '#/creances', 'rapports']]],
  ['Analyse', [['rapports', 'Rapports', 'chart', '#/rapports', 'rapports'], ['parametres', 'Paramètres', 'gear', '#/parametres', 'params']]]
];
const can = (mod, write) => { const d = S.user.droits || {}; const l = d.all || d[mod] || 0; return write ? l >= 2 : l >= 1; };
const GICO = { '': 'home', Ventes: 'file', Achats: 'cart', Tiers: 'users', Stock: 'box', 'Trésorerie': 'money', Analyse: 'chart' };
const initials = (n) => String(n || '?').trim().split(/\s+/).filter((w) => /[A-Za-zÀ-ÿ0-9]/.test(w[0])).slice(0, 2).map((w) => w[0].toUpperCase()).join('') || '?';
const avColor = (n) => { let h = 0; for (const c of String(n || '')) h = (h * 31 + c.charCodeAt(0)) % 360; return `hsl(${h} 55% 92%)`; };
const avatar = (n) => `<span class="av" style="background:${avColor(n)};color:hsl(${[...String(n || '')].reduce((h, c) => (h * 31 + c.charCodeAt(0)) % 360, 0)} 45% 32%)">${esc(initials(n))}</span>`;
let alertT = 0;
async function refreshAlerts(force) {
  if (!S.user || (!force && Date.now() - alertT < 20000)) return; alertT = Date.now();
  try { const D = await GET('/api/dashboard'); S.al = D; const n = D.retard_n + D.stock_bas; const bn = $('#bal'), bq = $('#bdv');
    if (bn) { bn.textContent = n; bn.hidden = !n; } if (bq) { bq.textContent = D.devis_ouverts; bq.hidden = !D.devis_ouverts; } } catch (e) {}
}
function shell() {
  const open = (S.open = S.open || {}); const collapsed = localStorage.gcSide === '1'; document.body.classList.toggle('sc', collapsed);
  const nav = MENU.map(([g, items]) => { const it = items.filter((x) => !x[4] || can(x[4])); if (!it.length) return ''; const gid = g || 'accueil'; const lab = !g ? '<div class="lbl">Accueil</div>' : (g === 'Ventes' ? '<div class="lbl">Espaces</div>' : '');
    if (!g) return lab + it.map((x) => `<a class="top1" href="${x[3]}" data-r="${x[0]}" title="${x[1]}"><span class="tile">${ico(x[2])}</span><span class="tx">${x[1]}</span></a>`).join('');
    return lab + `<div class="sg" data-g="${gid}"><button class="gh" type="button" title="${g}" data-first="${it[0][3]}"><span class="tile">${ico(GICO[g] || 'file')}</span><span class="tx">${g}</span><span class="cv">${ico('chev')}</span></button><div class="sub">${it.map((x) => `<a href="${x[3]}" data-r="${x[0]}" title="${x[1]}"><span class="tx">${x[1]}</span></a>`).join('')}</div></div>`; }).join('');
  const soc = S.params.societe || {}; const nom = soc.nom || 'Ma société'; const pays = GC.PAYS[S.params.pays] || GC.PAYS.DZ;
  document.getElementById('app').innerHTML = `<div class="app"><aside class="side"><div class="brand"><img src="logo.png" alt=""><span class="tx">Gestion Commerciale</span></div><button class="sfold" id="sfold" title="Réduire / agrandir le menu">${ico('left')}</button><nav>${nav}</nav>
    <div class="sbot">${can('params') ? `<a href="#/parametres" data-r="parametres" title="Paramètres"><span class="tile">${ico('gear')}</span><span class="tx">Paramètres</span></a>` : ''}<a href="#" id="out" title="Se déconnecter"><span class="tile">${ico('out')}</span><span class="tx">Déconnecter</span></a></div></aside>
    <div class="main"><header class="top"><div class="co"><span class="cobadge">${avatar(nom)}<b>${esc(nom)}</b><small>${esc(pays.nom || '')}</small></span></div><span class="sp"></span>
      <button class="tbtn" id="bq" title="Devis en attente">${ico('file')}<span>Devis</span><i class="cnt" id="bdv" hidden></i></button><div class="alw"><button class="tbtn" id="ba" title="Alertes">${ico('bell')}<span>Alertes</span><i class="cnt bad" id="bal" hidden></i></button><div class="alp" id="alp" hidden></div></div>
      <span class="chip-user"><span class="av sm">${esc(initials(S.user.nom))}</span><span><b>${esc(S.user.nom)}</b><small>${esc(S.user.role)}</small></span></span></header>
    <div class="phead"><h1 id="ttl"></h1><div class="acts" id="acts"></div></div><div id="view"></div>
    <footer class="foot"><span id="cp">© ${new Date().getFullYear()} Gestion Commerciale · CapNoor</span><span id="ver">${S.lic && S.lic.etat === 'essai' ? 'Essai : il reste ' + S.lic.reste_h + ' h · ' : ''}v${esc(S.version)}</span></footer></div></div>`;
  $('#out').onclick = async (e) => { e.preventDefault(); if (await cfm('Se déconnecter ?', { ok: 'Déconnecter' })) { await POST('/auth/logout').catch(() => {}); S.user = null; showLogin(); } };
  $('#sfold').onclick = () => { const c = !document.body.classList.contains('sc'); document.body.classList.toggle('sc', c); localStorage.gcSide = c ? '1' : '0'; };
  $$('.gh').forEach((b) => (b.onclick = () => { const g = b.parentElement; if (document.body.classList.contains('sc')) { location.hash = b.dataset.first; return; } g.classList.toggle('open'); open[g.dataset.g] = g.classList.contains('open'); }));
  $('#bq').onclick = () => { location.hash = '#/docs/devis'; };
  const alp = $('#alp'), draw = () => { const D = S.al || {}; const L = [[D.retard_n, 'facture(s) en retard de paiement', '#/docs/facture', 'bad'], [D.stock_bas, 'article(s) sous le seuil de stock', '#/articles', 'warn'], [D.devis_ouverts, 'devis en attente de réponse', '#/docs/devis', ''], [D.a_facturer, 'bon(s) de livraison à facturer', '#/docs/bl', '']].filter((x) => x[0]);
    alp.innerHTML = '<h4>Alertes</h4>' + (L.length ? L.map(([n, t, h, c]) => `<a href="${h}" class="${c}"><b>${n}</b> ${t}</a>`).join('') : '<p class="mut" style="margin:8px 12px">Rien à signaler.</p>'); };
  $('#ba').onclick = async (e) => { e.stopPropagation(); await refreshAlerts(true); draw(); alp.hidden = !alp.hidden; };
  document.addEventListener('click', (e) => { if (!e.target.closest('.alw')) alp.hidden = true; }, { once: false });
  alp.onclick = () => (alp.hidden = true);
  let taps = 0, tt; $('#ver').onclick = () => { taps++; clearTimeout(tt); tt = setTimeout(() => (taps = 0), 2500); if (taps >= 5) { taps = 0; S.outilsDemo = true; ntf('Outils de démonstration activés (Paramètres › À propos).'); } };
  refreshAlerts(true);
}
// ---- Pagination et barre d'actions communes aux listes
function pager(key, total) { const st = (S.pg = S.pg || {}); const p = (st[key] = st[key] || { page: 1, per: 13 }); const pages = Math.max(1, Math.ceil(total / p.per)); if (p.page > pages) p.page = pages; return { p, pages, from: (p.page - 1) * p.per, to: Math.min(total, p.page * p.per) }; }
function pagerHtml(g, total) { const { p, pages, from, to } = g; if (total <= 10) return `<div class="pgr"><span class="chipc">${total} élément(s)</span></div>`; return `<div class="pgr"><button class="btn sm" data-pg="1" ${p.page <= 1 ? 'disabled' : ''}>« Première</button><button class="btn sm" data-pg="${p.page - 1}" ${p.page <= 1 ? 'disabled' : ''}>← Précédent</button><span class="chipc">Page ${p.page} / ${pages}</span><button class="btn sm" data-pg="${p.page + 1}" ${p.page >= pages ? 'disabled' : ''}>Suivant →</button><button class="btn sm" data-pg="${pages}" ${p.page >= pages ? 'disabled' : ''}>Dernière »</button><span class="chipc">affichés ${from + 1}-${to} / ${total}</span><span class="sp"></span><select class="pps">${[10, 13, 25, 50, 100].map((n) => `<option value="${n}"${n === p.per ? ' selected' : ''}>${n} / page</option>`).join('')}</select></div>`; }
function bindPager(v, g, redraw) { $$('[data-pg]', v).forEach((b) => (b.onclick = () => { g.p.page = +b.dataset.pg; redraw(); })); const s = $('.pps', v); if (s) s.onchange = () => { g.p.per = +s.value; g.p.page = 1; redraw(); }; }
const actMenu = (items) => `<span class="am"><button class="btn" data-am>Actions ${ico('chev')}</button><div class="amp" hidden>${items.map(([id, l, i]) => `<button type="button" data-a="${id}">${ico(i)} ${l}</button>`).join('')}</div></span>`;
function bindActMenu(v, h) { const b = $('[data-am]', v); if (!b) return; const pnl = $('.amp', v); b.onclick = (e) => { e.stopPropagation(); pnl.hidden = !pnl.hidden; }; document.addEventListener('click', () => (pnl.hidden = true), { once: true }); $$('[data-a]', v).forEach((x) => (x.onclick = () => { pnl.hidden = true; h[x.dataset.a] && h[x.dataset.a](); })); }
async function boot() {
  let st; try { st = await GET('/api/etat'); } catch (e) { document.getElementById('app').innerHTML = `<div class="empty">${esc(e.message)}</div>`; return; }
  S.version = st.version; S.lic = st.licence || {}; if (S.lic.bloque) return showLock(S.lic); if (st.besoin_config) return showSetup();
  try { const me = await GET('/api/me'); S.user = me.user; S.params = me.params; applyTheme(); shell(); route(); } catch (e) { if (!S.user) showLogin(st); else console.error('boot', e.stack); }
}
function showLock(l) {
  const why = l.etat === 'licence_expiree' ? 'Votre licence a expiré le ' + esc(l.expire) + '.' : 'La période d\'essai de 48 heures est terminée.';
  document.getElementById('app').innerHTML = `<div class="login"><div class="l"><img src="logo.png" alt=""><h1>Gestion Commerciale</h1><p>${why} Vos données sont conservées. Saisissez une clé de licence pour continuer.</p></div>
  <div class="rr"><form id="kf"><h2>Licence</h2><label>Clé de licence<textarea name="cle" rows="4" required style="width:100%;font-family:monospace;font-size:12px" placeholder="GCL1...."></textarea></label>
  <button class="btn pri" style="height:40px;justify-content:center">Activer</button><div id="ke" class="bad"></div>${l.machine ? `<p style="color:var(--mut);font-size:12px">Identifiant de cet ordinateur : <b>${esc(l.machine)}</b></p>` : ''}<p style="color:var(--mut);font-size:12px">Pour obtenir une clé, contactez CapNoor.</p></form></div></div>`;
  const f = $('#kf'); f.onsubmit = async (e) => { e.preventDefault(); $('#ke').textContent = ''; try { await POST('/api/licence/activer', { cle: f.cle.value.trim() }); await boot(); } catch (x) { $('#ke').textContent = x.message; } };
}
function showLogin() {
  document.getElementById('app').innerHTML = `<div class="login"><div class="l"><div class="lt"><img src="logo.png" alt=""><h1>Gestion Commerciale</h1><p>Devis, factures, achats, stock et règlements, pour l'Algérie et le Maroc.</p>
  <ul class="lf"><li>${ico('file')}<span>Devis, bons de livraison et factures</span></li><li>${ico('box')}<span>Stock et achats fournisseurs</span></li><li>${ico('money')}<span>Règlements et suivi des impayés</span></li></ul><svg class="lill" viewBox="0 0 420 200" aria-hidden="true"><rect x="20" y="40" width="190" height="130" rx="10" fill="#2f7be0" fill-opacity=".35" stroke="#7fc4ff" stroke-opacity=".5"/><rect x="36" y="58" width="90" height="8" rx="4" fill="#cfe6ff"/><rect x="36" y="78" width="150" height="6" rx="3" fill="#8fb8e8"/><rect x="36" y="94" width="150" height="6" rx="3" fill="#8fb8e8"/><rect x="36" y="110" width="110" height="6" rx="3" fill="#8fb8e8"/><rect x="36" y="140" width="70" height="16" rx="3" fill="#38b6ff"/><rect x="228" y="20" width="170" height="110" rx="10" fill="#0a2a6a" fill-opacity=".7" stroke="#7fc4ff" stroke-opacity=".5"/><rect x="246" y="86" width="22" height="30" fill="#4fa8ff"/><rect x="278" y="64" width="22" height="52" fill="#2fb98f"/><rect x="310" y="76" width="22" height="40" fill="#f0a63a"/><rect x="342" y="46" width="22" height="70" fill="#8f6bf0"/><circle cx="330" cy="160" r="22" fill="#2fb98f"/><path d="M320 160l7 7 14-15" fill="none" stroke="#fff" stroke-width="4"/></svg></div><small class="lc">Développé par Djamel · CapNoor</small></div>
  <div class="rr"><form id="lf" class="lcard"><h2>Connexion</h2><p class="ls">Accédez à votre espace de gestion</p><label>Identifiant<span class="ic">${ico('user')}<input name="login" autocomplete="username" required></span></label><label>Mot de passe<span class="pw ic"><input name="password" type="password" autocomplete="current-password" required style="width:100%"><button type="button" id="eye" title="Afficher">${ico('eye')}</button></span></label>
  <button class="btn pri lb">Se connecter</button><div id="le" class="bad"></div></form></div></div>`;
  const f = $('#lf'); $('#eye').onclick = () => { const i = f.password; i.type = i.type === 'password' ? 'text' : 'password'; };
  f.onsubmit = async (e) => { e.preventDefault(); $('#le').textContent = ''; try { await POST('/auth/login', { login: f.login.value.trim(), password: f.password.value }); await boot(); } catch (x) { $('#le').textContent = x.message; } };
  f.login.focus();
}
function showSetup() {
  document.getElementById('app').innerHTML = `<div class="login"><div class="l"><img src="logo.png" alt=""><h1>Gestion Commerciale</h1><p>Bienvenue. Créez votre compte pour démarrer. Tout le reste se règle dans les Paramètres.</p></div>
  <div class="rr"><form id="sf"><h2>Créer le compte administrateur</h2><label>Identifiant *<input name="login" autocomplete="username" required></label><label>Mot de passe * (10 caractères, lettres et chiffres)<span class="pw"><input name="password" type="password" autocomplete="new-password" required style="width:100%"><button type="button" id="eye" title="Afficher">${ico('eye')}</button></span></label>
  <label style="flex-direction:row;align-items:flex-start;gap:8px;color:var(--txt);font-size:13px"><input type="checkbox" name="demo" checked style="height:auto;margin-top:2px"><span>Charger des données de démonstration fictives (clients, articles, devis, factures, règlements). Elles pourront être supprimées ensuite.</span></label>
  <button class="btn pri" style="height:40px;justify-content:center">Créer et démarrer</button><div id="le" class="bad"></div><p style="color:var(--mut);font-size:12px;margin:0">Société, pays, TVA et logo se règlent ensuite dans Paramètres.</p></form></div></div>`;
  const f = $('#sf'); $('#eye').onclick = () => { const i = f.password; i.type = i.type === 'password' ? 'text' : 'password'; };
  f.onsubmit = async (e) => { e.preventDefault(); $('#le').textContent = ''; try { await POST('/auth/config', { login: f.login.value, password: f.password.value, demo: f.demo.checked }); await boot(); } catch (x) { $('#le').textContent = x.message; } };
}
// ---- Aides diverses
function csv(name, head, rows) {
  const q = (v) => { v = v == null ? '' : String(v); return /[;"\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; };
  const txt = '\ufeff' + [head, ...rows].map((r) => r.map(q).join(';')).join('\r\n');
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([txt], { type: 'text/csv;charset=utf-8' })); a.download = name + '.csv'; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
}
function printHtml(title, body, css) {
  const f = document.createElement('iframe'); f.style.cssText = 'position:fixed;width:0;height:0;border:0'; document.body.appendChild(f); const d = f.contentDocument; d.open();
  d.write(`<!doctype html><html><head><meta charset="utf-8"><title>${esc(title)}</title><style>@page{size:A4;margin:12mm}body{font:12px Arial,sans-serif;color:#111;margin:0}${css || ''}</style></head><body>${body}</body></html>`); d.close();
  setTimeout(() => { f.contentWindow.focus(); f.contentWindow.print(); setTimeout(() => f.remove(), 3000); }, 350);
}
const debounce = (fn, ms) => { let t; return (...a) => { clearTimeout(t); t = setTimeout(() => fn(...a), ms || 250); }; };
const STATUT = { brouillon: ['Brouillon', 'mut'], valide: ['Validé', ''], accepte: ['Accepté', 'ok'], refuse: ['Refusé', 'bad'], annule: ['Annulé', 'bad'] };
const statutBadge = (d) => { if (d.type === 'devis' && d.statut === 'valide') return '<span class="badge">Émis</span>'; if (['facture', 'achat_facture', 'avoir', 'achat_avoir'].includes(d.type) && d.statut === 'valide') { if (d.type === 'avoir' || d.type === 'achat_avoir') return '<span class="badge">Validé</span>'; return d.reste <= 0.004 ? '<span class="badge ok">Payée</span>' : d.paye > 0 ? '<span class="badge warn">Partielle</span>' : '<span class="badge bad">Impayée</span>'; } const s = STATUT[d.statut] || [d.statut, '']; return `<span class="badge ${s[1]}">${s[0]}</span>`; };
function applyTheme() { const t = (S.params.prefs && S.params.prefs[S.user && S.user.login] && S.params.prefs[S.user.login].theme) || S.params.theme || 'societe'; document.documentElement.dataset.theme = t; }
