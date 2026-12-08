'use strict';
// Caisse (vente au comptoir)
const POS = { lignes: [], mode: 'especes', recu: '', q: '' };
function posTotal() { return POS.lignes.reduce((s, l) => s + l.qte * l.a.prix_vente * (1 - (l.remise_pct || 0) / 100) * (1 + (l.a.tva || 0) / 100), 0); }
function posTicketHtml(r, lignes, soc, C) {
  const rows = lignes.map((l) => `<tr><td>${esc(l.a.designation)}<br><small>${l.qte} x ${money(l.a.prix_vente)}</small></td><td class="r">${money(l.qte * l.a.prix_vente * (1 + (l.a.tva || 0) / 100))}</td></tr>`).join('');
  return `<div style="text-align:center"><b>${esc(soc.nom || '')}</b><br>${esc([soc.adresse, soc.ville].filter(Boolean).join(', '))}${soc.tel ? '<br>' + esc(soc.tel) : ''}<hr><b>Ticket ${esc(r.numero)}</b><br>${new Date().toLocaleString('fr-FR')}</div><table>${rows}</table><hr><div class="tt"><div class="g"><span>TOTAL</span><span>${money(r.total)} ${C}</span></div><div><span>${MODELAB[r.mode] || r.mode}</span><span>${money(r.recu)}</span></div>${r.rendu ? `<div><span>Rendu</span><span>${money(r.rendu)}</span></div>` : ''}</div><p style="text-align:center">Merci de votre visite</p>`;
}
pages.caisse = async () => {
  setTop('Caisse', `<button class="btn" id="cz">${ico('chart')} Clôture du jour</button>`, 'caisse');
  if (!can('ventes', true)) return '<div class="note">Droits insuffisants pour la caisse.</div>';
  const A = (S.posArts = await GET('/api/articles')).filter((a) => a.actif !== 0); const C = cur(); const soc = S.params.societe || {};
  const add = (a, q) => { const l = POS.lignes.find((x) => x.a.id === a.id); if (l) l.qte += q || 1; else POS.lignes.push({ a, qte: q || 1, remise_pct: 0 }); draw(); };
  const filt = () => { const q = POS.q.trim().toLowerCase(); return (q ? A.filter((a) => (a.designation || '').toLowerCase().includes(q) || (a.code || '').toLowerCase().includes(q)) : A).slice(0, 60); };
  const v = $('#view');
  const html = () => `<div class="pos"><div class="posl"><div class="tool"><span class="ic" style="flex:1">${ico('search')}<input id="pq" type="search" placeholder="Scanner un code-barres ou chercher un article (Entrée pour ajouter)" value="${esc(POS.q)}" autocomplete="off"></span></div>
    <div class="pgrid">${filt().map((a) => `<button class="pcard" data-a="${a.id}"><b>${esc(a.designation)}</b><small>${esc(a.code || '')}${a.type === 'produit' ? ' · stock ' + a.stock : ''}</small><span class="pp">${money(a.prix_vente)} ${C}</span></button>`).join('') || '<div class="empty">Aucun article.</div>'}</div></div>
    <div class="card posr"><h2>Ticket en cours</h2><div class="bd"><div class="plines">${POS.lignes.map((l, i) => `<div class="pl"><div class="pn">${esc(l.a.designation)}<small>${money(l.a.prix_vente)} ${C} · TVA ${l.a.tva}%</small></div><div class="pq"><button class="ib" data-m="${i}">−</button><input data-q="${i}" value="${l.qte}"><button class="ib" data-p="${i}">+</button></div><div class="pt">${money(l.qte * l.a.prix_vente * (1 + (l.a.tva || 0) / 100))}</div><button class="ib" data-d="${i}" title="Retirer">${ico('x')}</button></div>`).join('') || '<div class="empty">Ajoutez des articles.</div>'}</div>
      <div class="ptot"><span>Total à payer</span><b>${money(posTotal())} ${C}</b></div>
      <div class="seg" style="display:flex;margin:10px 0">${[['especes', 'Espèces'], ['carte', 'Carte'], ['cheque', 'Chèque']].map(([k, l]) => `<a data-md="${k}" class="${POS.mode === k ? 'on' : ''}" style="flex:1;text-align:center">${l}</a>`).join('')}</div>
      ${POS.mode === 'especes' ? `<label class="mut" style="display:block;font-size:12px">Montant reçu<input id="prc" style="width:100%;height:40px;font-size:18px" value="${esc(POS.recu)}" placeholder="${money(posTotal())}"></label><div class="prd">Rendu: <b>${money(Math.max(0, (parseFloat(String(POS.recu).replace(',', '.')) || posTotal()) - posTotal()))} ${C}</b></div>` : ''}
      <div class="tool" style="margin:12px 0 0"><button class="btn" id="pcl">Vider</button><span class="sp"></span><button class="btn pri" id="ppay" style="height:44px;font-size:16px" ${POS.lignes.length ? '' : 'disabled'}>Encaisser</button></div></div></div></div>`;
  const draw = () => { v.innerHTML = html(); wire(); const f = $('#pq', v); if (f) { f.focus(); f.setSelectionRange(f.value.length, f.value.length); } };
  const wire = () => {
    const pq = $('#pq', v); pq.oninput = () => { POS.q = pq.value; const keep = pq.selectionStart; draw(); };
    pq.onkeydown = (e) => { if (e.key !== 'Enter') return; const q = pq.value.trim(); if (!q) return; const ex = A.find((a) => (a.code || '').toLowerCase() === q.toLowerCase() || (a.code_barre || '') === q); const r = ex ? [ex] : filt(); if (r.length === 1) { POS.q = ''; add(r[0]); } else if (!r.length) ntf('Article introuvable.', true); };
    $$('[data-a]', v).forEach((b) => (b.onclick = () => add(A.find((a) => a.id === +b.dataset.a))));
    $$('[data-m]', v).forEach((b) => (b.onclick = () => { const l = POS.lignes[+b.dataset.m]; l.qte = Math.max(1, l.qte - 1); draw(); }));
    $$('[data-p]', v).forEach((b) => (b.onclick = () => { POS.lignes[+b.dataset.p].qte += 1; draw(); }));
    $$('[data-d]', v).forEach((b) => (b.onclick = () => { POS.lignes.splice(+b.dataset.d, 1); draw(); }));
    $$('[data-q]', v).forEach((i) => (i.onchange = () => { const q = parseFloat(String(i.value).replace(',', '.')); if (q > 0) POS.lignes[+i.dataset.q].qte = q; draw(); }));
    $$('[data-md]', v).forEach((b) => (b.onclick = () => { POS.mode = b.dataset.md; draw(); }));
    const rc = $('#prc', v); if (rc) rc.oninput = () => { POS.recu = rc.value; $('.prd b', v).textContent = money(Math.max(0, (parseFloat(String(rc.value).replace(',', '.')) || posTotal()) - posTotal())) + ' ' + C; };
    $('#pcl', v).onclick = () => { POS.lignes = []; POS.recu = ''; draw(); };
    $('#ppay', v).onclick = pay;
  };
  const pay = async () => {
    if (!POS.lignes.length) return; const snap = POS.lignes.slice(); const body = { lignes: snap.map((l) => ({ article_id: l.a.id, qte: l.qte, remise_pct: l.remise_pct })), mode: POS.mode, recu: POS.mode === 'especes' ? String(POS.recu).replace(',', '.') : '' };
    let r; try { r = await POST('/api/caisse/vente', body); } catch (e) { return fail(e); }
    POS.lignes = []; POS.recu = ''; draw(); refreshAlerts(true);
    const ok = await appDlg({ title: 'Vente enregistrée', width: 420, html: `<div style="text-align:center"><div class="mut">Ticket ${esc(r.numero)}</div><div style="font-size:30px;font-weight:700;margin:6px 0">${money(r.total)} ${C}</div>${r.rendu ? `<div>Rendu au client : <b>${money(r.rendu)} ${C}</b></div>` : '<div class="mut">Paiement reçu</div>'}</div>`, buttons: [{ t: 'Nouvelle vente', v: false }, { t: 'Imprimer le ticket', v: true, pri: true }] });
    if (ok) printHtml('Ticket ' + r.numero, posTicketHtml(r, snap, soc, C), 'body{font:12px Arial,sans-serif;width:72mm}table{width:100%}td{padding:2px 0}.r{text-align:right}hr{border:0;border-top:1px dashed #000}.tt div{display:flex;justify-content:space-between}.g{font-size:15px;font-weight:700}');
    const f = $('#pq', v); if (f) f.focus();
  };
  $('#cz').onclick = async () => { const J = await GET('/api/caisse/jour'); const rows = Object.entries(J.par).map(([k, m]) => `<li><span>${MODELAB[k] || k}</span><b>${money(m)} ${C}</b></li>`).join('');
    const ok = await appDlg({ title: 'Clôture du jour, ' + dfr(J.date), width: 460, html: `<div class="kpis" style="grid-template-columns:1fr 1fr"><div class="card kpi"><small>Tickets</small><b>${J.n}</b></div><div class="card kpi"><small>Total encaissé</small><b>${money(J.total)} ${C}</b></div></div><ul class="list">${rows || '<li><span class="mut">Aucune vente aujourd\'hui.</span></li>'}</ul>`, buttons: [{ t: 'Fermer', v: false }, { t: 'Imprimer', v: true, pri: true }] });
    if (ok) printHtml('Clôture ' + J.date, `<h2 style="text-align:center">${esc(soc.nom || '')}</h2><h3 style="text-align:center">Clôture de caisse du ${dfr(J.date)}</h3><table><tr><th>Mode</th><th class="r">Montant</th></tr>${Object.entries(J.par).map(([k, m]) => `<tr><td>${MODELAB[k] || k}</td><td class="r">${money(m)} ${C}</td></tr>`).join('')}<tr><th>Total (${J.n} tickets)</th><th class="r">${money(J.total)} ${C}</th></tr></table>`, 'table{border-collapse:collapse;width:100%}th,td{border:1px solid #444;padding:5px 8px}.r{text-align:right}'); };
  return { html: html(), bind: () => wire() };
};

// Depots et transferts
async function transfertDlg(art, deps, de) {
  const r = await formDlg({ title: 'Transfert: ' + art.designation, width: 480, values: { date: today(), de: de || deps[0].id, vers: (deps.find((d) => d.id !== (de || deps[0].id)) || deps[0]).id },
    fields: [{ k: 'de', l: 'Depuis', t: 'select', opts: deps.map((d) => [d.id, d.nom]), w: 'w2' }, { k: 'vers', l: 'Vers', t: 'select', opts: deps.map((d) => [d.id, d.nom]), w: 'w2' }, { k: 'qte', l: 'Quantité', t: 'number', step: 'any', req: 1, w: 'w2' }, { k: 'date', l: 'Date', t: 'date', w: 'w2' }, { k: 'note', l: 'Motif (facultatif)', w: 'w12' }] });
  if (!r) return false; await POST('/api/stock/transfert', { ...r, de: +r.de, vers: +r.vers, article_id: art.id }); ntf('Transfert enregistré.'); return true;
}
pages.depots = async () => {
  setTop('Dépôts', can('stock', true) ? `<button class="btn pri" id="dn">${ico('plus')} Nouveau dépôt</button>` : '', 'depots');
  const [D, M] = await Promise.all([GET('/api/depots'), GET('/api/stock/depots')]); const C = cur(); const act = M.depots;
  return { html: `<div class="card"><div class="twrap"><table><thead><tr><th>Dépôt</th><th>Adresse</th><th class="r">Articles</th><th class="r">Valeur au prix d'achat</th><th></th></tr></thead><tbody>${D.map((d) => `<tr><td><b>${esc(d.nom)}</b>${d.actif ? '' : ' <span class="badge mut">inactif</span>'}</td><td>${esc(d.adresse || '')}</td><td class="r">${d.nb}</td><td class="r">${money(d.valeur)} ${C}</td><td class="r dots">${can('stock', true) ? `<button class="btn sm" data-ed="${d.id}">Modifier</button>` : ''}</td></tr>`).join('')}</tbody></table></div></div>
    <div class="card" style="margin-top:12px"><div class="twrap"><table><thead><tr><th>Article</th>${act.map((d) => `<th class="r">${esc(d.nom)}</th>`).join('')}<th class="r">Total</th><th></th></tr></thead><tbody>${M.articles.map((a) => `<tr><td><b>${esc(a.designation)}</b><small style="display:block;color:#666">${esc(a.code)}</small></td>${act.map((d) => `<td class="r">${a.par[d.id] || 0}</td>`).join('')}<td class="r"><b>${act.reduce((s, d) => s + (a.par[d.id] || 0), 0)}</b> ${esc(a.unite)}</td><td class="r dots">${can('stock', true) && act.length > 1 ? `<button class="btn sm" data-tr="${a.id}">Transférer</button>` : ''}</td></tr>`).join('')}</tbody></table></div></div>`,
    bind: (v) => {
      const dn = $('#dn'); const edit = async (d) => { const r = await formDlg({ title: d ? 'Dépôt: ' + d.nom : 'Nouveau dépôt', width: 460, values: d || {}, fields: [{ k: 'nom', l: 'Nom', req: 1, w: 'w12' }, { k: 'adresse', l: 'Adresse', w: 'w12' }] }); if (!r) return; try { if (d) await PUT('/api/depots/' + d.id, { ...r, actif: d.actif }); else await POST('/api/depots', r); ntf('Enregistré.'); route(); } catch (e) { fail(e); } };
      if (dn) dn.onclick = () => edit(null); $$('[data-ed]', v).forEach((b) => (b.onclick = () => edit(D.find((x) => x.id === +b.dataset.ed))));
      $$('[data-tr]', v).forEach((b) => (b.onclick = async () => { try { if (await transfertDlg(M.articles.find((x) => x.id === +b.dataset.tr), act)) route(); } catch (e) { fail(e); } })); } };
};
