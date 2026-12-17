// Silhouette aux proportions des mensurations, habillée de la tenue.
// Mannequin de couture sans visage : aucune photo n'est demandée ni enregistrée.

import { contour } from './formes.js';

const DEFAUT = { hauteur: 165, poitrine: 90, taille: 72, hanches: 98 };
const PEAU = '#D9CCBF';

// Hauteurs relatives (0 = sommet du crâne, 1 = sol).
const Y = { menton: 0.125, cou: 0.15, epaule: 0.18, poitrine: 0.27, taille: 0.38, hanches: 0.5, entrejambe: 0.53,
  cuisse: 0.62, genou: 0.72, mollet: 0.83, cheville: 0.95, sol: 1 };
const LONGUEUR_Y = { hanche: 0.52, cuisse: 0.62, genou: 0.72, mollet: 0.84, cheville: 0.95 };
const MANCHE_Y = { sans: 0, courtes: 0.27, '3/4': 0.42, longues: 0.52 };
const AISANCE = { ample: 1.16, droite: 1.07, ajustee: 1.01 };
const EVASE = { ample: 1.45, droite: 1.15, ajustee: 1.02 };

export function svgMannequin(mesures, pieces, { hauteurPx = 420, foulard = 'cou' } = {}) {
  // Ensemble de sport et maillot couvrant : une tunique sur un pantalon ample, même couleur.
  pieces = pieces.flatMap(p => ['ensemble', 'maillot'].includes(p.categorie)
    ? [{ ...p, categorie: 'bas', type: 'pantalon', coupe: 'ample', longueur: 'cheville' }, { ...p, categorie: 'haut', longueur: p.categorie === 'maillot' ? 'genou' : 'cuisse' }]
    : [p]);
  const m = { ...DEFAUT, ...Object.fromEntries(Object.entries(mesures ?? {}).filter(([, v]) => v)) };
  const H = 400;                         // hauteur du corps en unités SVG
  const k = H / m.hauteur;               // unités par cm
  // Largeur de face ≈ tour / 3,1 (section elliptique du corps).
  const demi = tour => (tour / 3.1) * k / 2;
  const cx = 100, y = f => 10 + f * H;
  const w = {
    epaule: demi(m.poitrine) * 1.12, poitrine: demi(m.poitrine), taille: demi(m.taille), hanches: demi(m.hanches),
    cou: demi(m.poitrine) * 0.28, cheville: demi(m.hanches) * 0.13, genou: demi(m.hanches) * 0.22,
  };
  const ecartJambes = w.hanches * 0.08;

  // Profil horizontal du corps à une hauteur donnée (interpolation entre repères).
  const reperes = [[Y.epaule, w.epaule], [Y.poitrine, w.poitrine], [Y.taille, w.taille], [Y.hanches, w.hanches], [Y.entrejambe, w.hanches * 0.98]];
  const largeur = f => {
    if (f <= reperes[0][0]) return reperes[0][1];
    for (let i = 1; i < reperes.length; i++) if (f <= reperes[i][0]) {
      const [f0, w0] = reperes[i - 1], [f1, w1] = reperes[i];
      return w0 + (w1 - w0) * ((f - f0) / (f1 - f0));
    }
    return reperes.at(-1)[1];
  };

  const corps = [];
  // Tête et cou.
  corps.push(`<ellipse cx="${cx}" cy="${y(0.065)}" rx="${H * 0.042}" ry="${H * 0.058}" fill="${PEAU}"/>`);
  corps.push(`<rect x="${cx - w.cou}" y="${y(0.11)}" width="${w.cou * 2}" height="${y(Y.epaule) - y(0.11)}" fill="${PEAU}"/>`);
  // Buste.
  corps.push(`<path d="M${cx - w.epaule} ${y(Y.epaule)} C${cx - w.poitrine} ${y(0.22)} ${cx - w.poitrine} ${y(0.24)} ${cx - w.poitrine} ${y(Y.poitrine)}
    Q${cx - w.taille} ${y(0.33)} ${cx - w.taille} ${y(Y.taille)} Q${cx - w.hanches} ${y(0.44)} ${cx - w.hanches} ${y(Y.hanches)} L${cx - w.hanches * 0.98} ${y(Y.entrejambe)}
    L${cx + w.hanches * 0.98} ${y(Y.entrejambe)} L${cx + w.hanches} ${y(Y.hanches)} Q${cx + w.hanches} ${y(0.44)} ${cx + w.taille} ${y(Y.taille)}
    Q${cx + w.taille} ${y(0.33)} ${cx + w.poitrine} ${y(Y.poitrine)} C${cx + w.poitrine} ${y(0.24)} ${cx + w.poitrine} ${y(0.22)} ${cx + w.epaule} ${y(Y.epaule)} Z" fill="${PEAU}"/>`);
  // Jambes.
  for (const s of [-1, 1]) {
    const xh = cx + s * w.hanches * 0.5;
    corps.push(`<path d="M${cx + s * ecartJambes} ${y(Y.entrejambe)} L${cx + s * w.hanches * 0.98} ${y(Y.entrejambe - 0.03)}
      L${xh + s * w.genou} ${y(Y.genou)} L${xh + s * w.cheville * 0.9} ${y(Y.cheville)} L${xh - s * w.cheville * 0.9} ${y(Y.cheville)} L${xh - s * w.genou * 0.8} ${y(Y.genou)} Z" fill="${PEAU}"/>`);
    // Pied.
    corps.push(`<ellipse cx="${xh + s * 4}" cy="${y(0.975)}" rx="${w.cheville * 1.9}" ry="${H * 0.013}" fill="${PEAU}"/>`);
  }
  // Bras.
  const bras = (s, fin, couleur, largeurBras = 1) => {
    const x0 = cx + s * w.epaule, x1 = cx + s * (w.hanches * 1.3 + 4);
    const yb = y(Y.epaule + 0.37 * fin), xb = x0 + (x1 - x0) * fin;
    const e = H * 0.024 * largeurBras;
    return `<path d="M${x0 - s * e * 0.3} ${y(Y.epaule)} L${x0 + s * e} ${y(Y.epaule + 0.01)} L${xb + s * e * 0.8} ${yb} L${xb - s * e * 0.8} ${yb} Z" fill="${couleur}" stroke="${couleur === PEAU ? 'none' : contour(couleur)}" stroke-width="1"/>`;
  };
  for (const s of [-1, 1]) corps.push(bras(s, 1, PEAU));
  for (const s of [-1, 1]) corps.push(`<circle cx="${cx + s * (w.hanches * 1.3 + 4)}" cy="${y(Y.epaule + 0.38)}" r="${H * 0.016}" fill="${PEAU}"/>`);

  // ——— Vêtements, du dessous vers le dessus ———
  const habits = [];
  const trait = c => `fill="${c}" stroke="${contour(c)}" stroke-width="1.2" stroke-linejoin="round"`;
  const parCat = c => pieces.filter(p => p.categorie === c);
  const couches = pieces.filter(p => ['gilet', 'manteau', 'kimono'].includes(p.categorie));

  // Tronc d'un vêtement du haut (haut, robe ou couche), du haut des épaules à fLong.
  const tronc = (p, fLong, extra = 1) => {
    const a = (AISANCE[p.coupe] ?? 1.07) * extra;
    // Seules les robes s'évasent franchement ; hauts et couches tombent presque droit.
    const evMax = p.categorie === 'robe' ? 2 : 1.06;
    const ev = fLong > Y.hanches ? Math.min(EVASE[p.coupe] ?? 1.15, evMax) : 1;
    const bas = (fLong > Y.hanches ? w.hanches * ev : largeur(fLong)) * a;
    const pts = [[Y.epaule, w.epaule * a], [Y.poitrine, w.poitrine * a], [Y.taille, (p.coupe === 'ajustee' ? w.taille : (w.poitrine + w.taille) / 2) * a]];
    if (fLong > Y.hanches) pts.push([Y.hanches, w.hanches * a * Math.min(ev, 1.08)]);
    pts.push([fLong, bas]);
    const g = pts.map(([f, l]) => `${cx - l} ${y(f)}`).join(' L');
    const d = pts.slice().reverse().map(([f, l]) => `${cx + l} ${y(f)}`).join(' L');
    return `M${cx - w.cou * 1.4} ${y(Y.cou)} L${g} L${d} L${cx + w.cou * 1.4} ${y(Y.cou)} Z`;
  };
  const manches = (p, extra = 1) => {
    const fin = MANCHE_Y[p.manches ?? 'sans'] / MANCHE_Y.longues;
    if (!fin) return '';
    return [-1, 1].map(s => bras(s, fin, p.couleur.hex, (p.coupe === 'ample' ? 1.5 : 1.15) * extra)).join('');
  };

  for (const p of parCat('bas')) {
    const fl = LONGUEUR_Y[p.longueur] ?? Y.cheville;
    const a = AISANCE[p.coupe] ?? 1.07;
    if (p.type === 'pantalon') {
      for (const s of [-1, 1]) {
        const xh = cx + s * w.hanches * 0.5, l = p.coupe === 'ample' ? w.hanches * 0.55 : p.coupe === 'ajustee' ? w.cheville * 1.1 : w.genou * 1.05;
        habits.push(`<path d="M${cx} ${y(Y.taille)} L${cx + s * w.taille * a} ${y(Y.taille)} L${cx + s * w.hanches * a} ${y(Y.hanches)}
          L${xh + s * l} ${y(fl)} L${xh - s * l * (p.coupe === 'ample' ? 0.9 : 1)} ${y(fl)} L${cx + s * 1} ${y(Y.entrejambe + 0.02)} Z" ${trait(p.couleur.hex)}/>`);
      }
    } else {
      const ev = EVASE[p.coupe] ?? 1.15;
      habits.push(`<path d="M${cx - w.taille * a} ${y(Y.taille)} L${cx + w.taille * a} ${y(Y.taille)} L${cx + w.hanches * a} ${y(Y.hanches)}
        L${cx + w.hanches * ev * a} ${y(fl)} L${cx - w.hanches * ev * a} ${y(fl)} L${cx - w.hanches * a} ${y(Y.hanches)} Z" ${trait(p.couleur.hex)}/>`);
    }
  }
  for (const p of [...parCat('robe'), ...parCat('haut')]) {
    const fl = LONGUEUR_Y[p.longueur] ?? (p.categorie === 'robe' ? Y.genou : 0.52);
    habits.push(manches(p));
    habits.push(`<path d="${tronc(p, fl)}" ${trait(p.couleur.hex)}/>`);
  }
  for (const p of couches) {
    const fl = LONGUEUR_Y[p.longueur] ?? Y.hanches;
    habits.push(manches(p, 1.2));
    habits.push(`<path d="${tronc(p, fl, 1.1)}" ${trait(p.couleur.hex)}/>`);
    // Ouverture devant : on laisse voir le vêtement de dessous.
    const dessous = pieces.find(q => ['robe', 'haut'].includes(q.categorie));
    if (dessous) habits.push(`<path d="M${cx - w.cou * 1.2} ${y(Y.cou + 0.01)} L${cx - w.taille * 0.35} ${y(fl)} L${cx + w.taille * 0.35} ${y(fl)} L${cx + w.cou * 1.2} ${y(Y.cou + 0.01)} Z" fill="${dessous.couleur.hex}"/>`);
    habits.push(`<line x1="${cx - w.taille * 0.35}" y1="${y(fl)}" x2="${cx - w.cou * 1.2}" y2="${y(Y.cou + 0.01)}" stroke="${contour(p.couleur.hex)}"/><line x1="${cx + w.taille * 0.35}" y1="${y(fl)}" x2="${cx + w.cou * 1.2}" y2="${y(Y.cou + 0.01)}" stroke="${contour(p.couleur.hex)}"/>`);
  }
  for (const p of parCat('chaussures'))
    for (const s of [-1, 1]) habits.push(`<ellipse cx="${cx + s * w.hanches * 0.5 + s * 4}" cy="${y(0.972)}" rx="${w.cheville * 2.1}" ry="${H * 0.016}" ${trait(p.couleur.hex)}/>`);
  for (const p of parCat('accessoire')) {
    if (p.type === 'foulard' && foulard === 'tete') {
      // Foulard porté sur la tête et noué au cou.
      const r = H * 0.05;
      habits.push(`<path d="M${cx - r * 1.05} ${y(0.07)} A${r * 1.05} ${r * 1.25} 0 0 1 ${cx + r * 1.05} ${y(0.07)} L${cx + r * 1.1} ${y(0.12)}
        Q${cx + w.epaule * 0.7} ${y(0.17)} ${cx + w.epaule * 0.55} ${y(0.21)} L${cx - w.epaule * 0.55} ${y(0.21)} Q${cx - w.epaule * 0.7} ${y(0.17)} ${cx - r * 1.1} ${y(0.12)} Z" ${trait(p.couleur.hex)}/>`);
      habits.push(`<ellipse cx="${cx}" cy="${y(0.075)}" rx="${r * 0.62}" ry="${r * 0.78}" fill="${PEAU}"/>`);
    } else if (p.type === 'foulard') {
      // Foulard noué au cou, un pan qui tombe sur le devant.
      habits.push(`<path d="M${cx - w.cou * 1.8} ${y(0.125)} Q${cx} ${y(0.175)} ${cx + w.cou * 1.8} ${y(0.125)} L${cx + w.cou * 2} ${y(0.16)} Q${cx} ${y(0.21)} ${cx - w.cou * 2} ${y(0.16)} Z" ${trait(p.couleur.hex)}/>`);
      habits.push(`<path d="M${cx - 3} ${y(0.18)} L${cx + 9} ${y(0.3)} L${cx - 2} ${y(0.31)} L${cx - 9} ${y(0.19)} Z" ${trait(p.couleur.hex)}/>`);
    } else {
      const xs = cx + w.hanches * 1.3 + 10, ys = y(Y.hanches + 0.02);
      habits.push(`<path d="M${xs - 6} ${ys} Q${xs + 9} ${ys - 34} ${xs + 24} ${ys}" fill="none" stroke="${contour(p.couleur.hex)}" stroke-width="2"/>`);
      habits.push(`<rect x="${xs - 8}" y="${ys}" width="34" height="28" rx="5" ${trait(p.couleur.hex)}/>`);
    }
  }

  const largeurVue = 200;
  return `<svg viewBox="0 0 ${largeurVue} ${H + 20}" height="${hauteurPx}" role="img" aria-label="Silhouette habillée de la tenue">${corps.join('')}${habits.join('')}</svg>`;
}
