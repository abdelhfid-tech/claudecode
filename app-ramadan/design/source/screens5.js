const L = require('./lib');
const { APP, C, F, s, tile, mosaic, icon, screen, h1, p } = L;

// Motifs du carreau : écran de choix (réglages) et planche de comparaison.
// LIVRES fixe la liste et l'ordre des motifs proposés ; LIEUX donne l'étiquette courte de chaque carte.
// Choix du jury du 4 décembre 2026 : quatre motifs, Grenade par défaut (D-16, à confirmer).
const LIVRES = (process.env.MOTIFS_LIVRES || 'grenade,fes,seville,bursa').split(',').filter(Boolean);
const DEFAUT = process.env.MOTIF_DEFAUT || 'grenade';
const LIEUX = { grenade: 'Alhambra, XIVe siècle', fes: 'Zellige de Fès', seville: 'Décor almohade, XIIe siècle', bursa: 'Soieries ottomanes' };
const CHOISI = process.env.MOTIF_CHOISI || DEFAUT;

function motifsLivres() {
  const all = L.MOTIFS.liste();
  if (!LIVRES.length) return all;
  return LIVRES.map((k) => all.find((m) => m.key === k)).filter(Boolean);
}

const ALL5 = (st) => [st, st, st, st, st];

function choixMotif() {
  const ms = motifsLivres();
  const choisi = CHOISI || ms[0].key;
  const cartes = ms.map((m) => {
    const on = m.key === choisi;
    const apercu = mosaic([ALL5('tenue'), ['tenue', 'tenue', 'terre', 'tenue', 'tenue'], ['tenue', 'reprise', 'tenue', 'tenue', 'tenue'], ['tenue', 'tenue', 'encours', 'avenir', 'avenir']], 2, 46, { motif: m.key, label: 'Aperçu du motif ' + m.nom });
    return `
    <label style="${s({ position: 'relative', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '8px', padding: '16px 10px 14px', borderRadius: '18px', background: on ? C.blanc : 'transparent', border: on ? '2px solid ' + C.encre : '1.5px solid ' + C.trait, cursor: 'pointer', boxSizing: 'border-box' })}">
      <input type="radio" name="motif"${on ? ' checked' : ''} aria-label="${m.nom}" style="${s({ position: 'absolute', opacity: '0', width: '1px', height: '1px' })}">
      ${on ? `<span style="${s({ position: 'absolute', top: '10px', right: '10px', width: '24px', height: '24px', borderRadius: '12px', background: C.encre, display: 'flex', alignItems: 'center', justifyContent: 'center' })}">${icon('check', 16, '#FFFFFF', 2.4)}</span>` : ''}
      ${apercu}
      <span style="${s({ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '0' })}">
        <span style="${s({ fontFamily: F.kufi, fontWeight: '600', fontSize: '19px', lineHeight: '1.25' })}">${m.nom}</span>
        <span style="${s({ fontSize: '13px', lineHeight: '1.3', color: C.encre2, textAlign: 'center' })}">${LIEUX[m.key] || ''}</span>
      </span>
    </label>`;
  }).join('');
  const inner = `
<div style="${s({ padding: '56px 24px 0', display: 'flex', flexDirection: 'column', gap: '14px' })}">
  <div style="${s({ display: 'flex', alignItems: 'center', gap: '8px' })}">
    <button type="button" aria-label="Retour" style="${s({ width: '40px', height: '40px', marginLeft: '-8px', display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'transparent', border: 'none', cursor: 'pointer' })}">${icon('back', 22, C.encre, 2)}</button>
  </div>
  <div style="${s({ display: 'flex', flexDirection: 'column', gap: '6px', marginTop: '-8px' })}">
    ${h1('Motif du carreau', { size: 28 })}
    ${p('Choisis le dessin de tes carreaux. Les fenêtres, leur ordre et leurs couleurs ne changent pas.', { size: 15.5, color: C.encre2 })}
  </div>
  <fieldset style="${s({ margin: '4px 0 0', padding: '0', border: 'none', display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' })}">
    <legend style="${s({ position: 'absolute', width: '1px', height: '1px', overflow: 'hidden', clip: 'rect(0 0 0 0)' })}">Motif du carreau</legend>
    ${cartes}
  </fieldset>
  <div style="${s({ display: 'flex', alignItems: 'flex-start', gap: '10px', fontSize: '14px', lineHeight: '1.45', color: C.encre2 })}">${icon('grid', 18, C.encre2, 2)}<span>Ta mosaïque, ton widget et ta carte de l’Aïd prennent ce motif, jours passés compris. L’icône de l’app ne change pas.</span></div>
</div>`;
  return screen(inner);
}

function planche() {
  const W = 1280;
  const ms = motifsLivres();
  const fini = L.moisSimule({ courant: 99, seed: 7 });
  const aid = fini.map((d) => d.map((x) => (x === 'tenue' ? 'tenue' : 'avenir')));
  const jour = ['tenue', 'terre', 'reprise', 'dispense', 'encours'];
  const colTitre = (t) => `<span style="${s({ fontSize: '13px', fontWeight: '600', color: C.encre2 })}">${t}</span>`;
  const rows = ms.map((m, i) => `
  <div style="${s({ display: 'grid', gridTemplateColumns: '236px 132px 96px 276px 268px', alignItems: 'center', gap: '36px', padding: '22px 0', borderTop: i ? '1px solid ' + C.chauxProfond : 'none' })}">
    <div style="${s({ display: 'flex', flexDirection: 'column', gap: '4px' })}">
      <span style="${s({ fontFamily: F.kufi, fontWeight: '600', fontSize: '26px', lineHeight: '1.15', wordSpacing: '0.08em' })}">${m.nom}${m.key === DEFAUT ? `<span style="${s({ marginLeft: '10px', fontFamily: F.texte, fontWeight: '500', fontSize: '13px', color: C.w3, verticalAlign: 'middle' })}">par défaut</span>` : ''}</span>
      <span style="${s({ fontSize: '14px', lineHeight: '1.45', color: C.encre2 })}">${m.origine}</span>
    </div>
    ${tile(132, ALL5('tenue'), { motif: m.key, label: m.nom + ' : carreau tenu' })}
    ${tile(96, jour, { motif: m.key, label: m.nom + ' : un jour mêlé' })}
    ${mosaic(fini.slice(0, 12), 6, 46, { motif: m.key, label: m.nom + ' : douze jours' })}
    <div style="${s({ background: C.nuit, borderRadius: '14px', padding: '14px', display: 'flex', justifyContent: 'center' })}">${mosaic(aid.slice(0, 12), 6, 40, { motif: m.key, dark: true, gouttiere: 0, label: m.nom + ' : carte de l’Aïd' })}</div>
  </div>`).join('');

  const regle = (t, d) => `<div style="${s({ display: 'flex', gap: '14px', padding: '11px 0', borderTop: '1px solid ' + C.chauxProfond })}"><span style="${s({ marginTop: '4px', flexShrink: '0' })}">${tile(18, ALL5('tenue'), { glaze: false, gap: 0.8, label: 'Règle' })}</span><div style="${s({ display: 'flex', flexDirection: 'column', gap: '2px' })}"><span style="${s({ fontWeight: '600', fontSize: '16px' })}">${t}</span><span style="${s({ fontSize: '14.5px', color: C.encre2, lineHeight: '1.45' })}">${d}</span></div></div>`;

  const html = `
<div style="${s({ width: W + 'px', boxSizing: 'border-box', padding: '56px 64px 60px', background: C.chaux, color: C.encre, fontFamily: F.texte, fontSize: '16px', lineHeight: '1.5' })}">
  <header style="${s({ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', gap: '32px', paddingBottom: '26px', borderBottom: '1.5px solid ' + C.encre })}">
    <div style="${s({ display: 'flex', flexDirection: 'column', gap: '8px' })}">
      <h1 style="${s({ margin: '0', fontFamily: F.kufi, fontWeight: '700', fontSize: '44px', lineHeight: '1.05', wordSpacing: '0.08em' })}">Les motifs du carreau</h1>
      <span style="${s({ fontSize: '17px', color: C.encre2, maxWidth: '760px' })}">Chacun choisit le dessin de ses carreaux. Le motif change la forme des pièces, jamais leur sens : mêmes fenêtres, même ordre, mêmes couleurs, mêmes états.</span>
    </div>
    <span style="${s({ fontFamily: F.kufi, fontWeight: '600', fontSize: '22px', color: C.encre2, whiteSpace: 'nowrap' })}">${ms.length} motifs</span>
  </header>
  <div style="${s({ display: 'grid', gridTemplateColumns: '236px 132px 96px 276px 268px', gap: '36px', padding: '18px 0 2px' })}">
    ${colTitre('Motif')}${colTitre('Carreau tenu')}${colTitre('Un jour mêlé')}${colTitre('Douze jours')}${colTitre('Carte de l’Aïd')}
  </div>
  ${rows}
  <div style="${s({ marginTop: '18px', paddingTop: '30px', borderTop: '1.5px solid ' + C.encre, display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '56px' })}">
    <section>
      <h2 style="${s({ margin: '0 0 8px', fontFamily: F.kufi, fontWeight: '600', fontSize: '24px', lineHeight: '1.2' })}">Ce qui ne change jamais</h2>
      ${regle('Cinq pièces, dans le même ordre.', 'Coin haut gauche, Fajr à Dhuhr, puis dans le sens du soleil ; la nuit au cœur.')}
      ${regle('Les couleurs et les six états.', 'Tenue, en terre, reprise, en cours, à venir, dispense : même rendu, mêmes textures, dans tous les motifs.')}
      ${regle('Aucun motif ne se gagne.', 'Tous sont proposés dès le premier jour. Tenir des fenêtres ne débloque rien : le carreau n’est pas une récompense.')}
    </section>
    <section>
      <h2 style="${s({ margin: '0 0 8px', fontFamily: F.kufi, fontWeight: '600', fontSize: '24px', lineHeight: '1.2' })}">Où le motif s’applique</h2>
      ${regle('Partout où l’on voit ses jours.', 'Carreau du jour, mosaïque, widget, bouclier, carte de l’Aïd. Le changement vaut aussi pour les jours passés.')}
      ${regle('Pas sur la marque.', 'L’icône et le logo restent le carreau de Fès. L’icône neutre et le bouton Stop restent un octogone.')}
      ${regle('Choisi dans les réglages, à tout moment.', 'Grenade par défaut, à confirmer (D-16). Le choix reste sur le téléphone et n’est jamais envoyé.')}
    </section>
  </div>
</div>`;
  return html;
}

module.exports = {
  '17-choix-motif': { title: 'Choix du motif du carreau', html: choixMotif },
  '18-motifs': { title: 'Les motifs du carreau', html: planche, w: 1280, h: 650 + 177 * 4 },
};
module.exports._LIEUX = LIEUX;
