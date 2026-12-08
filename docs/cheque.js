'use strict';
// Impression de cheques: modeles par banque (positions en mm), apercu et impression
const CH_CHAMPS = [['montant', 'Montant en chiffres', 0], ['lettres1', 'Montant en lettres, ligne 1', 1], ['lettres2', 'Montant en lettres, ligne 2', 1], ['benef', 'Bénéficiaire (ordre)', 1], ['lieu', 'Lieu', 0], ['date', 'Date', 0]];
const CH_DEFAUT = () => ({ id: 'defaut', nom: 'Modèle standard (à calibrer)', l: 175, h: 80, dx: 0, dy: 0, champs: {
  lettres1: { x: 30, y: 22, w: 120, s: 10 }, lettres2: { x: 15, y: 30, w: 135, s: 10 }, benef: { x: 30, y: 39, w: 120, s: 10 },
  montant: { x: 128, y: 50, w: 40, s: 13 }, lieu: { x: 30, y: 52, w: 40, s: 10 }, date: { x: 78, y: 52, w: 30, s: 10 } } });
// Bibliotheque: seul le format marocain 175x80 mm est confirme (Bank Al-Maghrib, circulaire 12/G/06, via sources secondaires).
// Les positions des champs de chaque banque ne sont pas publiees: toutes les banques partent du modele standard et se calibrent une fois.
const CH_BANQUES = { MA: ['Attijariwafa bank', 'Banque Populaire', 'BMCE Bank of Africa', 'CIH Bank', 'BMCI', 'Société Générale Maroc', 'Crédit Agricole du Maroc', 'CFG Bank', 'Al Barid Bank', 'Bank Assafa', 'Umnia Bank'], DZ: ['BNA', 'CPA', 'BEA', 'BDL', 'BADR', 'CNEP-Banque', 'AGB', 'BNP Paribas El Djazaïr', 'Société Générale Algérie', 'Al Baraka Bank'] };
const chBiblio = () => [].concat(...['MA', 'DZ'].map((c) => CH_BANQUES[c].map((n) => { const m = CH_DEFAUT(); m.id = 'b' + c + n.replace(/[^A-Za-z]/g, '').slice(0, 10); m.nom = n + (c === 'MA' ? ' (Maroc)' : ' (Algérie)'); m.verif = c === 'MA' ? 'format' : 'inconnu'; return m; })));
const chVerifLab = (m) => (m.verif === 'format' ? 'Format 175×80 mm confirmé · positions à calibrer' : m.verif === 'inconnu' ? 'Format à vérifier · positions à calibrer' : 'Modèle personnalisé');
function chequeHtml(m, d, opt) {
  opt = opt || {}; const g = (k) => m.champs[k]; const f = (k, txt, extra) => { const c = g(k); return `<div style="position:absolute;left:${(+c.x || 0) + (+m.dx || 0)}mm;top:${(+c.y || 0) + (+m.dy || 0)}mm;width:${+c.w || 60}mm;font:${+c.s || 10}pt Arial,sans-serif;white-space:nowrap;overflow:hidden;line-height:1.1;${extra || ''}">${esc(txt)}</div>`; };
  const maxc = (k) => Math.max(10, Math.floor((+g(k).w || 100) / ((+g(k).s || 10) * 0.2)));
  const mots = String(d.lettres || '').split(' '); let l1 = '', l2 = ''; const lim = maxc('lettres1'); mots.forEach((w) => { if (!l2 && (l1 + ' ' + w).trim().length <= lim) l1 = (l1 + ' ' + w).trim(); else l2 = (l2 + ' ' + w).trim(); });
  const grid = opt.grid ? `<div style="position:absolute;inset:0;background-image:linear-gradient(#cfe0f5 1px,transparent 1px),linear-gradient(90deg,#cfe0f5 1px,transparent 1px);background-size:10mm 10mm"></div>` : '';
  const barre = d.barre ? `<div style="position:absolute;left:${(+m.dx || 0) + 4}mm;top:${(+m.dy || 0) + 4}mm;width:26mm;height:0;border-top:0.4mm solid #000;transform:rotate(-20deg);transform-origin:left"></div><div style="position:absolute;left:${(+m.dx || 0) + 4}mm;top:${(+m.dy || 0) + 8}mm;width:26mm;height:0;border-top:0.4mm solid #000;transform:rotate(-20deg);transform-origin:left"></div>` : '';
  return `<div style="position:relative;width:${m.l}mm;height:${m.h}mm;overflow:hidden;${opt.cadre ? 'border:1px solid #888;background:#fffef6' : ''}">${grid}${barre}${f('lettres1', l1)}${f('lettres2', l2)}${f('benef', d.benef)}${f('montant', d.montant, 'font-weight:bold')}${f('lieu', d.lieu)}${f('date', d.date)}</div>`;
}
function chequePrint(m, d, grid) { printHtml('Chèque ' + d.benef, chequeHtml(m, d, { grid }), `@page{size:${m.l}mm ${m.h}mm;margin:0}html,body{margin:0;padding:0}`); }
async function chequeModeles() { const r = await GET('/api/cheques/modeles'); return r.length ? r : [CH_DEFAUT()]; }
async function chequeDlg(p) {
  const M = await chequeModeles(); const P = S.params, soc = P.societe || {}; const C = cur();
  const last = localStorage.getItem('gc_chq_modele'); const m0 = M.find((x) => x.id === last) || M[0];
  const vals = { modele: m0.id, benef: p.tiers_nom, montant: p.montant, date: p.date || today(), lieu: soc.ville || '', barre: '0' };
  const prep = (r) => { const m = M.find((x) => x.id === r.modele) || M[0]; const mt = +r.montant || 0; return [m, { benef: r.benef, montant: GC.fmt(mt), lettres: GC.enLettres(mt, P.pays), lieu: r.lieu ? 'À ' + r.lieu : '', date: 'Le ' + dfr(r.date), barre: r.barre === '1' }]; };
  const r = await formDlg({ title: 'Imprimer le chèque', width: 760, ok: 'Imprimer', values: vals,
    fields: [{ k: 'modele', l: 'Modèle de chèque (banque)', t: 'select', opts: M.map((x) => [x.id, x.nom]), w: 'w2' }, { k: 'barre', l: 'Chèque barré', t: 'select', opts: [['0', 'Non'], ['1', 'Oui (deux traits)']], w: 'w2' }, { k: 'benef', l: 'Bénéficiaire', req: 1, w: 'w12' }, { k: 'montant', l: 'Montant (' + C + ')', t: 'number', step: '0.01', req: 1, w: 'w2' }, { k: 'date', l: 'Date du chèque', t: 'date', w: 'w2' }, { k: 'lieu', l: 'Lieu', w: 'w12' }],
    extra: '<div class="mut" style="font-size:12px;margin:10px 0 4px">Aperçu (le fond du chèque n\'est pas imprimé, seules les données le sont). Réglez les modèles dans Paramètres › Chèques.</div><div id="chp" style="overflow:auto"></div>',
    onOpen: (mo) => { const draw = () => { const o = {}; $$('[name]', mo).forEach((i) => (o[i.name] = i.value)); const [m, d] = prep(o); $('#chp', mo).innerHTML = chequeHtml(m, d, { cadre: 1 }); }; $$('[name]', mo).forEach((i) => { i.oninput = draw; i.onchange = draw; }); draw(); } });
  if (!r) return false; const [m, d] = prep(r); localStorage.setItem('gc_chq_modele', m.id); chequePrint(m, d); return true;
}
async function chequesTab(head) {
  const w = can('params', true); let M = await chequeModeles(); let cur_ = M.find((x) => x.id === localStorage.getItem('gc_chq_edit')) || M[0];
  const sample = () => ({ benef: 'Société Exemple SARL', montant: GC.fmt(12450.5), lettres: GC.enLettres(12450.5, S.params.pays), lieu: 'À ' + ((S.params.societe || {}).ville || 'Casablanca'), date: 'Le ' + dfr(today()), barre: false });
  return { html: head + `<div class="card"><div class="bd"><p class="mut" style="margin-top:0">Chaque banque a sa propre mise en page de chèque. Créez un modèle par banque, puis réglez la position de chaque champ en millimètres depuis le coin haut gauche du chèque. Faites un essai sur une feuille, posez-la sur un vrai chèque à la lumière, puis corrigez.</p>
    <div class="tool" style="margin-bottom:10px"><select id="cm"></select>${w ? '<button class="btn" id="cn">Nouveau</button><button class="btn" id="cd">Dupliquer</button><button class="btn" id="cb">Ajouter une banque…</button><button class="btn" id="cx">Supprimer</button>' : ''}<span class="sp"></span><button class="btn" id="cg">Grille</button><button class="btn" id="ct">Imprimer un essai</button>${w ? '<button class="btn pri" id="cs">Enregistrer</button>' : ''}</div>
    <div id="cv" class="note" style="margin-bottom:10px"></div><div class="frm" id="cf"></div><div style="overflow:auto;margin-top:12px" id="cpv"></div></div></div>`,
    bind: (v) => {
      let grid = true; const save = async () => { try { M = (await PUT('/api/cheques/modeles', M)); ntf('Modèles enregistrés.'); } catch (e) { fail(e); } };
      const draw = () => { $('#cpv', v).innerHTML = chequeHtml(cur_, sample(), { cadre: 1, grid }); };
      const fill = () => { const sel = $('#cm', v); sel.innerHTML = M.map((x) => `<option value="${esc(x.id)}" ${x.id === cur_.id ? 'selected' : ''}>${esc(x.nom)}</option>`).join('');
        const num = (k, l, val, step) => `<label class="w6">${l}<input type="number" step="${step || 0.5}" data-k="${k}" value="${val}" ${w ? '' : 'disabled'}></label>`;
        $('#cf', v).innerHTML = `<label class="w2">Nom de la banque / du modèle<input data-k="nom" value="${esc(cur_.nom)}" ${w ? '' : 'disabled'}></label>${num('l', 'Largeur (mm)', cur_.l)}${num('h', 'Hauteur (mm)', cur_.h)}${num('dx', 'Décalage gauche/droite (mm)', cur_.dx || 0, 0.1)}${num('dy', 'Décalage haut/bas (mm)', cur_.dy || 0, 0.1)}`
          + '<div class="w12"><table><thead><tr><th>Champ</th><th class="r">Gauche (mm)</th><th class="r">Haut (mm)</th><th class="r">Largeur (mm)</th><th class="r">Taille (pt)</th></tr></thead><tbody>' + CH_CHAMPS.map(([k, l]) => `<tr><td style="white-space:nowrap">${l}</td>${['x', 'y', 'w', 's'].map((a) => `<td class="r"><input type="number" step="${a === 's' ? 1 : 0.5}" style="width:80px" data-c="${k}" data-a="${a}" value="${cur_.champs[k][a]}" ${w ? '' : 'disabled'}></td>`).join('')}</tr>`).join('') + '</tbody></table></div>';
        $('#cv', v).innerHTML = '<b>' + esc(chVerifLab(cur_)) + '.</b> ' + (cur_.verif ? 'Calibrage en 3 étapes : 1) Imprimer un essai (avec grille) sur une feuille. 2) Poser la feuille sur un vrai chèque de cette banque, à la lumière. 3) Corriger les positions et le décalage, puis Enregistrer.' : '');
        $$('[data-k]', v).forEach((i) => (i.oninput = () => { cur_[i.dataset.k] = i.dataset.k === 'nom' ? i.value : +i.value; if (i.dataset.k === 'nom') { const o = $('#cm', v).selectedOptions[0]; if (o) o.textContent = i.value; } draw(); }));
        $$('[data-c]', v).forEach((i) => (i.oninput = () => { cur_.champs[i.dataset.c][i.dataset.a] = +i.value; draw(); })); draw(); };
      $('#cm', v).onchange = (e) => { cur_ = M.find((x) => x.id === e.target.value); localStorage.setItem('gc_chq_edit', cur_.id); fill(); };
      $('#cg', v).onclick = () => { grid = !grid; draw(); }; $('#ct', v).onclick = () => chequePrint(cur_, sample(), true);
      if (w) { $('#cs', v).onclick = save;
        const add = (b) => { const n = JSON.parse(JSON.stringify(b)); n.id = 'm' + Date.now().toString(36); n.nom = b.nom + ' (copie)'; M.push(n); cur_ = n; fill(); };
        $('#cb', v).onclick = async () => { const B = chBiblio().filter((b) => !M.some((x) => x.id === b.id)); if (!B.length) return ntf('Toutes les banques sont déjà ajoutées.'); const r = await formDlg({ title: 'Ajouter une banque', width: 460, ok: 'Ajouter', fields: [{ k: 'b', l: 'Banque', t: 'select', opts: B.map((b) => [b.id, b.nom + (b.verif === 'format' ? '' : ' (format à vérifier)')]), w: 'w12' }] }); if (!r) return; const b = B.find((x) => x.id === r.b); M.push(b); cur_ = b; fill(); };
        $('#cn', v).onclick = () => { const n = CH_DEFAUT(); n.nom = 'Nouvelle banque'; add(n); cur_.nom = 'Nouvelle banque'; fill(); }; $('#cd', v).onclick = () => add(cur_);
        $('#cx', v).onclick = async () => { if (M.length < 2) return ntf('Gardez au moins un modèle.', true); if (!await cfm('Supprimer le modèle « ' + cur_.nom + ' » ?', { ok: 'Supprimer' })) return; M = M.filter((x) => x !== cur_); cur_ = M[0]; fill(); }; }
      fill(); } };
}
