'use strict';
const DT = { devis: ['Devis', 'Nouveau devis', 'ventes'], commande: ['Commandes clients', 'Nouvelle commande', 'ventes'], bl: ['Bons de livraison', 'Nouveau bon de livraison', 'ventes'], facture: ['Factures', 'Nouvelle facture', 'ventes'], avoir: ['Avoirs', 'Nouvel avoir', 'ventes'],
  achat_commande: ['Commandes fournisseurs', 'Nouvelle commande', 'achats'], achat_reception: ['Réceptions', 'Nouvelle réception', 'achats'], achat_facture: ['Factures fournisseurs', 'Nouvelle facture', 'achats'] };
const TLAB = { devis: 'Devis', commande: 'Bon de commande', bl: 'Bon de livraison', facture: 'Facture', avoir: 'Avoir', achat_commande: 'Commande fournisseur', achat_reception: 'Bon de réception', achat_facture: 'Facture fournisseur' };
const PAYABLE = ['facture', 'avoir', 'achat_facture'];
const MODELAB = { especes: 'Espèces', cheque: 'Chèque', virement: 'Virement', carte: 'Carte', traite: 'Traite' };

pages.accueil = async () => {
  setTop('Tableau de bord', '', 'accueil'); const D = await GET('/api/dashboard'); const C = cur(); const max = Math.max(1, ...D.mois.map((m) => Math.max(m.ventes, m.achats)));
  const mn = ['janv', 'févr', 'mars', 'avr', 'mai', 'juin', 'juil', 'août', 'sept', 'oct', 'nov', 'déc'];
  const nudge = !(S.params.societe && S.params.societe.nom) ? `<div class="note i">Complétez votre société (nom, identifiants légaux, pays, logo) : <a href="#/parametres/societe"><b>Paramètres › Société</b></a>. Ces informations sont imprimées sur vos documents.</div>` : '';
  const vide = D.mois.every((m) => !m.ventes && !m.achats) && !((D.recents || D.derniers || []).length);
  const demo = vide ? `<div class="note i">Aucune donnée pour le moment. <button class="btn sm" id="dd">Charger des données de démonstration</button> (clients, articles, devis, factures et règlements fictifs).</div>` : '';
  return { html: demo + nudge + `<div class="kpis">
    <div class="card kpi"><small>Ventes du mois (HT)</small><b>${money(D.ca_mois)} ${C}</b><i>Année: ${money(D.ca_annee)} ${C}</i></div>
    <div class="card kpi"><small>Créances clients</small><b>${money(D.creances)} ${C}</b><i>${D.nb_clients} clients actifs</i></div>
    <div class="card kpi ${D.retard_n ? 'bad' : ''}"><small>Factures en retard</small><b>${D.retard_n}</b><i>${money(D.retard_montant)} ${C}</i></div>
    <div class="card kpi"><small>Dettes fournisseurs</small><b>${money(D.dettes)} ${C}</b><i>&nbsp;</i></div>
    <div class="card kpi ${D.stock_bas ? 'warn' : ''}"><small>Articles sous le seuil</small><b>${D.stock_bas}</b><i>${D.nb_articles} articles</i></div></div>
    <div class="grid2"><div class="card"><h2>Ventes et achats, 12 derniers mois (HT)</h2><div class="chart">${D.mois.map((m) => `<div class="col" title="${m.mois}: ventes ${money(m.ventes)}, achats ${money(m.achats)}"><div class="bars"><i style="height:${Math.round(m.ventes / max * 100)}%"></i><i class="a" style="height:${Math.round(m.achats / max * 100)}%"></i></div><small>${mn[+m.mois.slice(5) - 1]}</small></div>`).join('')}</div><div class="legend"><span><i></i>Ventes</span><span><i class="a"></i>Achats</span></div></div>
    <div class="card"><h2>À traiter</h2><div class="bd"><ul class="list">
      <li><span>Devis en attente</span><b>${D.devis_ouverts} · ${money(D.devis_montant)} ${C}</b></li>
      <li><span>Bons de livraison à facturer</span><b>${D.a_facturer}</b></li>
      <li><span>Factures en retard</span><b class="${D.retard_n ? 'bad' : ''}">${D.retard_n}</b></li>
      <li><span>Articles sous le seuil</span><b class="${D.stock_bas ? 'bad' : ''}">${D.stock_bas}</b></li></ul></div></div></div>
    <div class="grid2" style="margin-top:14px"><div class="card"><h2>Derniers documents</h2><div class="twrap" style="max-height:none"><table><tbody>${D.recents.map((d) => `<tr class="cl" data-go="#/doc/${d.id}"><td>${esc(TLAB[d.type])}</td><td>${esc(d.numero || 'brouillon')}</td><td>${esc(d.tiers_nom)}</td><td class="r">${money(d.total_net)} ${C}</td><td>${statutBadge(d)}</td></tr>`).join('') || '<tr><td class="empty">Aucun document</td></tr>'}</tbody></table></div></div>
    <div class="card"><h2>Meilleurs clients (année)</h2><div class="bd"><ul class="list">${D.top.map((t) => `<li><a href="#/tiers/fiche/${t.id}">${esc(t.nom)}</a><b>${money(t.v)} ${C}</b></li>`).join('') || '<li class="mut">Aucune vente</li>'}</ul></div></div></div>`,
    bind: (v) => { bindGo(v); const b = $('#dd', v); if (b) b.onclick = async () => { try { await POST('/api/demo/charger'); ntf('Données de démonstration chargées.'); route(); } catch (e) { fail(e); } }; } };
};
function bindGo(v) { $$('[data-go]', v).forEach((r) => (r.onclick = (e) => { if (e.target.closest('a,button')) return; location.hash = r.dataset.go; })); }

pages.docs = async ([type]) => {
  const T = DT[type]; if (!T) throw new Error('Type inconnu.'); const sens = ['devis', 'commande', 'bl', 'facture', 'avoir'].includes(type) ? 'vente' : 'achat';
  setTop(T[0], can(T[2], true) ? `<a class="btn pri" href="#/doc/new/${type}">${ico('plus')} ${T[1]}</a>` : '', type);
  const st = (S.f = S.f || {}); const f = (st[type] = st[type] || { q: '', statut: '', from: '', to: '', impaye: '' }); const C = cur();
  const payable = PAYABLE.includes(type);
  const load = async (v) => {
    const rows = await GET('/api/docs?' + qs({ type, q: f.q, statut: f.statut, from: f.from, to: f.to, impaye: f.impaye, limit: 300 }));
    const tot = rows.reduce((s, r) => s + (r.statut === 'annule' ? 0 : r.total_net), 0), res = rows.reduce((s, r) => s + r.reste, 0);
    $('#dl', v).innerHTML = rows.length ? `<table class="tl"><thead><tr><th>N°</th><th>Date</th><th>${sens === 'vente' ? 'Client' : 'Fournisseur'}</th><th class="r">Total HT</th><th class="r">Total TTC</th>${payable ? '<th class="r">Reste à payer</th>' : ''}<th>Statut</th></tr></thead><tbody>${rows.map((d) => `<tr class="cl" data-go="#/doc/${d.id}"><td><b>${esc(d.numero || '—')}</b></td><td>${dfr(d.date)}</td><td>${esc(d.tiers_nom)}</td><td class="r">${money(d.total_ht)}</td><td class="r">${money(d.total_net)}</td>${payable ? `<td class="r ${d.reste > 0.004 ? 'bad' : ''}">${d.statut === 'valide' ? money(d.reste) : ''}</td>` : ''}<td>${statutBadge(d)}</td></tr>`).join('')}</tbody><tfoot><tr><td colspan="4">${rows.length} document(s)</td><td class="r">${money(tot)} ${C}</td>${payable ? `<td class="r">${money(res)}</td>` : ''}<td></td></tr></tfoot></table>` : '<div class="empty">Aucun document pour ces critères.</div>';
    bindGo(v); S.lastRows = rows;
  };
  const stOpts = type === 'devis' ? [['', 'Tous'], ['brouillon', 'Brouillon'], ['valide', 'Émis'], ['accepte', 'Accepté'], ['refuse', 'Refusé'], ['annule', 'Annulé']] : [['', 'Tous'], ['brouillon', 'Brouillon'], ['valide', 'Validé'], ['annule', 'Annulé']];
  return { html: `<div class="tool"><input type="search" id="fq" placeholder="Rechercher (n°, tiers, référence)" value="${esc(f.q)}"><select id="fs">${stOpts.map(([v, l]) => `<option value="${v}"${f.statut === v ? ' selected' : ''}>${l}</option>`).join('')}</select>
    <input type="date" id="ff" value="${f.from}" title="Du"><input type="date" id="ft" value="${f.to}" title="Au">${payable ? `<label style="display:flex;gap:6px;align-items:center"><input type="checkbox" id="fi" ${f.impaye ? 'checked' : ''} style="height:16px;width:16px">Impayées</label>` : ''}
    <button class="btn" id="fr" title="Effacer les filtres">${ico('x')} Actualiser</button><span class="sp"></span><button class="btn" id="fx">${ico('down')} Excel</button></div><div class="card"><div class="twrap" id="dl"></div></div>`,
    bind: (v) => { const re = debounce(() => load(v).catch(fail), 250);
      $('#fq', v).oninput = (e) => { f.q = e.target.value; re(); }; $('#fs', v).onchange = (e) => { f.statut = e.target.value; load(v).catch(fail); }; $('#ff', v).onchange = (e) => { f.from = e.target.value; load(v).catch(fail); }; $('#ft', v).onchange = (e) => { f.to = e.target.value; load(v).catch(fail); };
      const fi = $('#fi', v); if (fi) fi.onchange = (e) => { f.impaye = e.target.checked ? '1' : ''; load(v).catch(fail); };
      $('#fr', v).onclick = () => { Object.assign(f, { q: '', statut: '', from: '', to: '', impaye: '' }); route(); };
      $('#fx', v).onclick = () => csv(DT[type][0], ['N°', 'Date', 'Tiers', 'Total HT', 'Total TTC', 'Payé', 'Reste', 'Statut'], (S.lastRows || []).map((d) => [d.numero || '', dfr(d.date), d.tiers_nom, d.total_ht, d.total_net, d.paye, d.reste, d.statut]));
      load(v).catch(fail); } };
};

// ---------- Tiers
const TIERS_FORM = (pays, type) => { const P = GC.PAYS[pays]; const leg = P.legauxTiers.map(([k, l]) => ({ k, l, w: 'w2' }));
  return [{ k: 'type', l: 'Type', t: 'select', opts: [['client', 'Client'], ['fournisseur', 'Fournisseur'], ['les_deux', 'Client et fournisseur']], w: 'w2' }, { k: 'code', l: 'Code (automatique si vide)', w: 'w2' }, { k: 'nom', l: 'Nom / raison sociale', req: 1, w: 'w12' },
    { k: 'contact', l: 'Contact', w: 'w2' }, { k: 'tel', l: 'Téléphone', w: 'w2' }, { k: 'email', l: 'Email', w: 'w2' }, { k: 'adresse', l: 'Adresse', w: 'w2' }, { k: 'ville', l: 'Ville', w: 'w2' }, { h: 'Identification fiscale' }, ...leg,
    { h: 'Comptabilité' }, { k: 'solde_initial', l: `Solde initial (${P.symbole}, positif = nous doit)`, t: 'number', step: '0.01', w: 'w2' }, { k: 'plafond', l: 'Plafond de crédit', t: 'number', step: '0.01', w: 'w2' }, { k: 'notes', l: 'Notes', t: 'textarea', w: 'w12' }]; };
async function tiersDlg(t, type0) {
  const v = t || { type: type0 === 'fournisseur' ? 'fournisseur' : 'client', solde_initial: 0, plafond: 0 };
  const r = await formDlg({ title: t ? 'Modifier ' + t.nom : 'Nouveau tiers', fields: TIERS_FORM(S.params.pays), values: v, width: 680 }); if (!r) return false;
  if (t) await PUT('/api/tiers/' + t.id, r); else await POST('/api/tiers', r); ntf('Enregistré.'); return true;
}
pages.tiers = async ([a, b]) => {
  if (a === 'fiche') return tiersFiche(+b);
  const type = a === 'fournisseur' ? 'fournisseur' : 'client'; const lab = type === 'client' ? 'Clients' : 'Fournisseurs';
  setTop(lab, can('tiers', true) ? `<button class="btn pri" id="nt">${ico('plus')} ${type === 'client' ? 'Nouveau client' : 'Nouveau fournisseur'}</button>` : '', type === 'client' ? 'clients' : 'fournisseurs');
  const C = cur(); let rows = []; const st = (S.tq = S.tq || {});
  const load = async (v) => { rows = await GET('/api/tiers?' + qs({ type, q: st[type] || '' }));
    $('#tl', v).innerHTML = rows.length ? `<table><thead><tr><th>Code</th><th>Nom</th><th>Ville</th><th>Téléphone</th><th class="r">${type === 'client' ? 'Solde (nous doit)' : 'Solde (nous devons)'}</th></tr></thead><tbody>${rows.map((t) => `<tr class="cl" data-go="#/tiers/fiche/${t.id}"><td>${esc(t.code)}</td><td><b>${esc(t.nom)}</b> ${t.type === 'les_deux' ? '<span class="badge mut">client + fournisseur</span>' : ''}</td><td>${esc(t.ville)}</td><td>${esc(t.tel)}</td><td class="r ${type === 'client' && t.position > 0 ? 'bad' : ''}">${money(type === 'client' ? t.position : -t.position)} ${C}</td></tr>`).join('')}</tbody></table>` : '<div class="empty">Aucun résultat.</div>'; bindGo(v); };
  return { html: `<div class="tool"><input type="search" id="tq" placeholder="Rechercher (nom, code, téléphone, ville)" value="${esc(st[type] || '')}"><span class="sp"></span><button class="btn" id="tx">${ico('down')} Excel</button></div><div class="card"><div class="twrap" id="tl"></div></div>`,
    bind: (v) => { $('#tq', v).oninput = debounce((e) => { st[type] = e.target.value; load(v).catch(fail); }); const nt = $('#nt'); if (nt) nt.onclick = async () => { try { if (await tiersDlg(null, type)) load(v); } catch (e) { fail(e); } };
      $('#tx', v).onclick = () => csv(lab, ['Code', 'Nom', 'Ville', 'Téléphone', 'Email', 'Solde'], rows.map((t) => [t.code, t.nom, t.ville, t.tel, t.email, t.position])); load(v).catch(fail); } };
};
async function tiersFiche(id) {
  const R = await GET('/api/tiers/' + id + '/releve'); const t = R.tiers; const C = cur(); const isC = t.type !== 'fournisseur';
  const docs = await GET('/api/docs?' + qs({ tiers: id, limit: 100 }).replace('limit=100', 'limit=100') + '&type=' + Object.keys(DT).join(','));
  setTop(t.nom, `${can('tiers', true) ? `<button class="btn" id="te">${ico('edit')} Modifier</button>` : ''}${can('paiements', true) ? `<button class="btn" id="tp">${ico('money')} Règlement / avance</button>` : ''}`, isC && t.type === 'client' ? 'clients' : 'fournisseurs');
  const P = GC.PAYS[S.params.pays]; const ids = P.legauxTiers.map(([k, l]) => t[k] ? `${l}: ${esc(t[k])}` : '').filter(Boolean).join(' · ');
  return { html: `<div class="grid2"><div class="card"><h2>Informations</h2><div class="bd"><ul class="list"><li><span class="mut">Code</span><b>${esc(t.code)}</b></li><li><span class="mut">Contact</span><span>${esc(t.contact)}</span></li><li><span class="mut">Téléphone</span><span>${esc(t.tel)}</span></li><li><span class="mut">Email</span><span>${esc(t.email)}</span></li><li><span class="mut">Adresse</span><span>${esc([t.adresse, t.ville].filter(Boolean).join(', '))}</span></li><li><span class="mut">Identification</span><span>${ids || '—'}</span></li>${t.notes ? `<li><span class="mut">Notes</span><span>${esc(t.notes)}</span></li>` : ''}</ul></div></div>
    <div class="card kpi"><small>${R.position >= 0 ? 'Solde: ce tiers nous doit' : 'Solde: nous devons à ce tiers'}</small><b class="${R.position > 0 ? 'bad' : ''}">${money(Math.abs(R.position))} ${C}</b>${t.plafond ? `<i>Plafond de crédit: ${money(t.plafond)} ${C}${R.position > t.plafond ? ' <span class="bad">(dépassé)</span>' : ''}</i>` : '<i>&nbsp;</i>'}</div></div>
    <div class="card" style="margin-top:14px"><h2>Relevé de compte</h2><div class="twrap" style="max-height:340px"><table><thead><tr><th>Date</th><th>Opération</th><th class="r">Débit</th><th class="r">Crédit</th><th class="r">Solde</th></tr></thead><tbody>
    ${R.solde_initial ? `<tr><td></td><td>Solde initial</td><td></td><td></td><td class="r">${money(R.solde_initial)}</td></tr>` : ''}${R.lignes.map((l) => `<tr><td>${dfr(l.date)}</td><td>${l.doc_id ? `<a href="#/doc/${l.doc_id}">${esc(l.lib)}</a>` : esc(l.lib)}</td><td class="r">${l.debit ? money(l.debit) : ''}</td><td class="r">${l.credit ? money(l.credit) : ''}</td><td class="r">${money(l.solde)}</td></tr>`).join('') || '<tr><td colspan="5" class="empty">Aucune opération</td></tr>'}</tbody></table></div></div>
    <div class="card" style="margin-top:14px"><h2>Documents</h2><div class="twrap" style="max-height:300px"><table><tbody>${docs.map((d) => `<tr class="cl" data-go="#/doc/${d.id}"><td>${esc(TLAB[d.type])}</td><td><b>${esc(d.numero || 'brouillon')}</b></td><td>${dfr(d.date)}</td><td class="r">${money(d.total_net)} ${C}</td><td>${statutBadge(d)}</td></tr>`).join('') || '<tr><td class="empty">Aucun document</td></tr>'}</tbody></table></div></div>`,
    bind: (v) => { bindGo(v); const e = $('#te'); if (e) e.onclick = async () => { try { if (await tiersDlg(t)) route(); } catch (x) { fail(x); } }; const p = $('#tp'); if (p) p.onclick = async () => { try { if (await reglementDlg({ tiers_id: id, sens: isC ? 'in' : 'out' })) route(); } catch (x) { fail(x); } }; } };
}
async function reglementDlg(base) {
  const r = await formDlg({ title: 'Règlement / avance', width: 520, ok: 'Enregistrer', values: { date: today(), mode: 'virement', sens: base.sens || 'in' }, fields: [{ k: 'sens', l: 'Sens', t: 'select', opts: [['in', 'Encaissement (reçu du tiers)'], ['out', 'Décaissement (payé au tiers)']], w: 'w12' }, { k: 'date', l: 'Date', t: 'date', w: 'w2', req: 1 }, { k: 'montant', l: 'Montant', t: 'number', step: '0.01', w: 'w2', req: 1 },
    { k: 'mode', l: 'Mode', t: 'select', opts: Object.entries(MODELAB), w: 'w2' }, { k: 'reference', l: 'Référence (n° chèque, virement)', w: 'w2' }, { k: 'note', l: 'Note', w: 'w12' }] });
  if (!r) return false; await POST('/api/paiements', { ...r, tiers_id: base.tiers_id }); ntf('Règlement enregistré.'); return true;
}

// ---------- Articles
pages.articles = async () => {
  setTop('Articles', can('articles', true) ? `<button class="btn pri" id="na">${ico('plus')} Nouvel article</button>` : '', 'articles');
  const cats = await GET('/api/categories'); const st = (S.aq = S.aq || { q: '', cat: '', bas: '' }); let rows = []; const C = cur();
  const load = async (v) => { rows = await GET('/api/articles?' + qs({ q: st.q, categorie: st.cat, bas: st.bas }));
    $('#al', v).innerHTML = rows.length ? `<table><thead><tr><th>Code</th><th>Désignation</th><th>Catégorie</th><th>Unité</th><th class="r">Prix achat</th><th class="r">Prix vente HT</th><th class="r">TVA</th><th class="r">Stock</th></tr></thead><tbody>${rows.map((a) => `<tr class="cl" data-id="${a.id}"><td>${esc(a.code)}</td><td><b>${esc(a.designation)}</b> ${a.type === 'service' ? '<span class="badge mut">service</span>' : ''}</td><td>${esc(a.categorie)}</td><td>${esc(a.unite)}</td><td class="r">${money(a.prix_achat)}</td><td class="r">${money(a.prix_vente)}</td><td class="r">${a.tva} %</td><td class="r">${a.type === 'service' ? '' : `<span class="${a.stock_min > 0 && a.stock <= a.stock_min ? 'bad' : ''}">${a.stock}</span>`}</td></tr>`).join('')}</tbody></table>` : '<div class="empty">Aucun article.</div>';
    $$('tr[data-id]', v).forEach((r) => (r.onclick = () => articleDlg(rows.find((x) => x.id === +r.dataset.id), cats).then((ok) => ok && route()).catch(fail))); };
  return { html: `<div class="tool"><input type="search" id="aq" placeholder="Rechercher (code, désignation)" value="${esc(st.q)}"><select id="ac"><option value="">Toutes catégories</option>${cats.map((c) => `<option value="${c.id}"${String(st.cat) === String(c.id) ? ' selected' : ''}>${esc(c.nom)}</option>`).join('')}</select>
    <label style="display:flex;gap:6px;align-items:center"><input type="checkbox" id="ab" ${st.bas ? 'checked' : ''} style="height:16px;width:16px">Stock bas</label><span class="sp"></span><button class="btn" id="ax">${ico('down')} Excel</button></div><div class="card"><div class="twrap" id="al"></div></div>`,
    bind: (v) => { $('#aq', v).oninput = debounce((e) => { st.q = e.target.value; load(v).catch(fail); }); $('#ac', v).onchange = (e) => { st.cat = e.target.value; load(v).catch(fail); }; $('#ab', v).onchange = (e) => { st.bas = e.target.checked ? '1' : ''; load(v).catch(fail); };
      const na = $('#na'); if (na) na.onclick = () => articleDlg(null, cats).then((ok) => ok && route()).catch(fail);
      $('#ax', v).onclick = () => csv('Articles', ['Code', 'Désignation', 'Catégorie', 'Unité', 'Prix achat', 'Prix vente', 'TVA', 'Stock'], rows.map((a) => [a.code, a.designation, a.categorie || '', a.unite, a.prix_achat, a.prix_vente, a.tva, a.type === 'service' ? '' : a.stock])); load(v).catch(fail); } };
};
async function articleDlg(a, cats) {
  const P = GC.PAYS[S.params.pays]; const v = a ? { ...a } : { type: 'produit', unite: 'u', tva: P.tvaDef, prix_achat: 0, prix_vente: 0, stock_min: 0 };
  const fields = [{ k: 'type', l: 'Type', t: 'select', opts: [['produit', 'Produit (stock suivi)'], ['service', 'Service']], w: 'w2' }, { k: 'code', l: 'Code (automatique si vide)', w: 'w2' }, { k: 'designation', l: 'Désignation', req: 1, w: 'w12' },
    { k: 'categorie', l: 'Catégorie', w: 'w2', ph: 'Tapez ou choisissez' }, { k: 'unite', l: 'Unité', w: 'w6' }, { k: 'tva', l: 'TVA %', t: 'select', opts: P.tva.map((x) => [x, x + ' %']), w: 'w6' },
    { k: 'prix_achat', l: 'Prix d\'achat HT', t: 'number', step: '0.01', w: 'w2' }, { k: 'prix_vente', l: 'Prix de vente HT', t: 'number', step: '0.01', w: 'w2' }, { k: 'stock_min', l: 'Seuil d\'alerte stock', t: 'number', step: '1', w: 'w2' }, ...(a ? [] : [{ k: 'stock_initial', l: 'Stock initial', t: 'number', step: '1', w: 'w2' }]), { k: 'notes', l: 'Notes', t: 'textarea', w: 'w12' }];
  v.categorie = a ? a.categorie || '' : ''; const extra = `<datalist id="cl">${cats.map((c) => `<option value="${esc(c.nom)}">`).join('')}</datalist>`;
  const r = await formDlg({ title: a ? 'Article ' + a.code : 'Nouvel article', fields, values: v, width: 640, extra, onOpen: (m) => { const i = $('[name=categorie]', m); i.setAttribute('list', 'cl'); } }); if (!r) return false;
  if (a) await PUT('/api/articles/' + a.id, r); else await POST('/api/articles', r); ntf('Enregistré.'); return true;
}
pages.stock = async () => {
  setTop('Stock', '', 'stock'); const R = await GET('/api/rapports/stock'); const C = cur(); const st = (S.sq = S.sq || '');
  return { html: `<div class="kpis"><div class="card kpi"><small>Articles en stock</small><b>${R.articles.length}</b><i>&nbsp;</i></div><div class="card kpi"><small>Valeur au prix d'achat</small><b>${money(R.valeur_achat)} ${C}</b><i>&nbsp;</i></div><div class="card kpi"><small>Valeur au prix de vente</small><b>${money(R.valeur_vente)} ${C}</b><i>&nbsp;</i></div><div class="card kpi ${R.articles.filter((a) => a.bas).length ? 'warn' : ''}"><small>Sous le seuil</small><b>${R.articles.filter((a) => a.bas).length}</b><i>&nbsp;</i></div></div>
    <div class="tool"><input type="search" id="sq" placeholder="Rechercher un article" value="${esc(st)}"><span class="sp"></span><button class="btn" id="sx">${ico('down')} Excel</button></div><div class="card"><div class="twrap" id="sl"></div></div>`,
    bind: (v) => { const draw = () => { const q = ($('#sq', v).value || '').toLowerCase(); S.sq = q; const rows = R.articles.filter((a) => !q || (a.designation + a.code).toLowerCase().includes(q)).sort((a, b) => (b.bas - a.bas) || a.designation.localeCompare(b.designation));
      $('#sl', v).innerHTML = `<table><thead><tr><th>Code</th><th>Désignation</th><th class="r">Stock</th><th class="r">Seuil</th><th class="r">Valeur achat</th><th></th></tr></thead><tbody>${rows.map((a) => `<tr><td>${esc(a.code)}</td><td>${esc(a.designation)}</td><td class="r ${a.bas ? 'bad' : ''}"><b>${a.stock}</b> ${esc(a.unite)}</td><td class="r">${a.stock_min || ''}</td><td class="r">${money(a.valeur_achat)}</td><td class="r dots"><button class="btn sm" data-mv="${a.id}">Mouvements</button> ${can('stock', true) ? `<button class="btn sm" data-aj="${a.id}">Ajuster</button>` : ''}</td></tr>`).join('')}</tbody></table>`;
      $$('[data-aj]', v).forEach((b) => (b.onclick = async () => { const a = R.articles.find((x) => x.id === +b.dataset.aj); const r = await formDlg({ title: 'Ajustement: ' + a.designation, width: 440, values: { date: today() }, fields: [{ k: 'qte', l: 'Quantité (+ entrée, − sortie)', t: 'number', step: 'any', req: 1, w: 'w2' }, { k: 'date', l: 'Date', t: 'date', w: 'w2' }, { k: 'note', l: 'Motif (inventaire, casse, perte…)', w: 'w12', req: 1 }] }); if (!r) return; try { await POST('/api/stock/ajustement', { ...r, article_id: a.id }); ntf('Stock ajusté.'); route(); } catch (e) { fail(e); } }));
      $$('[data-mv]', v).forEach((b) => (b.onclick = async () => { const a = R.articles.find((x) => x.id === +b.dataset.mv); const m = await GET('/api/articles/' + a.id + '/mouvements'); appDlg({ title: 'Mouvements: ' + a.designation, width: 640, html: `<div class="twrap" style="max-height:60svh"><table><thead><tr><th>Date</th><th>Opération</th><th class="r">Quantité</th></tr></thead><tbody>${m.map((x) => `<tr><td>${dfr(x.date)}</td><td>${x.doc_id ? `<a href="#/doc/${x.doc_id}" data-close>${esc(TLAB[x.doc_type] || x.type)} ${esc(x.numero || '')}</a>` : esc(x.note || x.type)}</td><td class="r ${x.qte < 0 ? 'bad' : 'ok'}">${x.qte > 0 ? '+' : ''}${x.qte}</td></tr>`).join('') || '<tr><td colspan="3" class="empty">Aucun mouvement</td></tr>'}</tbody></table></div>`, onOpen: (md) => $$('[data-close]', md).forEach((l) => l.addEventListener('click', () => md.remove())) }); })); };
      $('#sq', v).oninput = debounce(draw, 150); $('#sx', v).onclick = () => csv('Stock', ['Code', 'Désignation', 'Unité', 'Stock', 'Seuil', 'Valeur achat', 'Valeur vente'], R.articles.map((a) => [a.code, a.designation, a.unite, a.stock, a.stock_min, a.valeur_achat, a.valeur_vente])); draw(); } };
};
