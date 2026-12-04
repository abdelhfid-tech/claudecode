// Séville : la sebka almohade, réseau de losanges formé d'arcs lobés entrecroisés
// (minaret de la Giralda à Séville, 1184-1198 ; minaret de la Kasbah de Marrakech, vers 1185-1190).
//
// Construction. La cellule centrale est un losange dont les sommets touchent le milieu des
// bords du carreau. Son côté haut-droit s (de T = (0.5, 0) à R = (1, 0.5)) est une ligne
// mixte : une droite près de chaque sommet et, entre les deux, deux lobes qui bombent vers le
// coin et se rejoignent en un redent tourné vers la cellule. Le dessus de la cellule est donc
// un arc polylobé (quatre lobes et une clé pointue), comme les arcs des panneaux de sebka.
// Comme dans une vraie sebka, toutes les cellules du réseau sont égales par translation : le
// côté bas-gauche de la cellule est s décalé de (-0.5, +0.5), et les deux autres côtés s'en
// déduisent par la symétrie verticale. Chaque ligne du réseau est une suite d'arcs lobés
// tournés vers le haut ; le bas de chaque cellule est pincé par le dos des arcs du dessous ;
// les quatre coins de quatre carreaux voisins recomposent une cellule identique à la
// cellule centrale : la mosaïque du mois est une sebka continue.
// Les coins du haut sont les écoinçons au-dessus de l'arc (deux échancrures et un redent),
// ceux du bas les talons (deux lobes). Avec deux lobes moyens plutôt qu'un grand, les quatre
// coins gardent la même épaisseur (cercle inscrit 0,144 et 0,131 du côté) et les droites près
// des sommets laissent voir le losange du réseau.
const g = require('../geom');

const DEBUT = 0.18; // début du premier lobe, en fraction du côté T -> R (le second finit à 1 - DEBUT)
const RENTRE = 0.008; // les extrémités des lobes sont rentrées vers la cellule (équilibre des coins)
const REDENT = 0.038; // le redent entre les deux lobes est rentré de cette distance
const N = 14; // points par lobe

// Arc de cercle de p à q, de flèche h, bombé vers la gauche du trajet (vers le coin pour T -> R).
function lobe(p, q, h, n) {
  const dx = q[0] - p[0], dy = q[1] - p[1];
  const c = Math.hypot(dx, dy);
  const nx = dy / c, ny = -dx / c;
  const r = (c * c / 4 + h * h) / (2 * h);
  const cx = (p[0] + q[0]) / 2 + (h - r) * nx, cy = (p[1] + q[1]) / 2 + (h - r) * ny;
  const a0 = Math.atan2(p[1] - cy, p[0] - cx);
  const a1 = Math.atan2(q[1] - cy, q[0] - cx);
  // l'arc passe par l'apex, du côté de la normale : on prend le sens qui le contient
  const apex = [(p[0] + q[0]) / 2 + h * nx, (p[1] + q[1]) / 2 + h * ny];
  const am = Math.atan2(apex[1] - cy, apex[0] - cx);
  const tau = g.TAU || Math.PI * 2, norm = (a) => ((a % tau) + tau) % tau;
  const sweep = norm(am - a0) < norm(a1 - a0) ? norm(a1 - a0) : -norm(a0 - a1);
  const out = g.arc(cx, cy, r, a0, a0 + sweep, n);
  out[0] = p; out[n] = q;
  return out;
}

// Retire les points en double, alignés ou en aller-retour.
function simplifie(pts) {
  const a = g.clean(pts);
  for (let i = 0; a.length > 3 && i < a.length; ) {
    const p = a[(i - 1 + a.length) % a.length], q = a[i], r = a[(i + 1) % a.length];
    const ux = q[0] - p[0], uy = q[1] - p[1], vx = r[0] - q[0], vy = r[1] - q[1];
    const lu = Math.hypot(ux, uy), lv = Math.hypot(vx, vy);
    if (lu < 1e-9 || lv < 1e-9 || Math.abs(ux * vy - uy * vx) / (lu * lv) < 1e-7) { a.splice(i, 1); i = 0; } else i++;
  }
  return a;
}

// Les cinq pièces à partir du côté haut-droit s de la cellule centrale.
function reseau(s) {
  const mir = (p) => [1 - p[0], p[1]];
  const rev = (a) => a.slice().reverse();
  const hautGauche = s.map(mir); // T -> L
  const basGauche = s.map(([x, y]) => [x - 0.5, y + 0.5]); // L -> B
  const basDroit = basGauche.map(mir); // R -> B
  const centre = s.concat(basDroit.slice(1), rev(basGauche).slice(1), rev(hautGauche).slice(1, -1));
  const coinHD = s.concat([[1, 0]]);
  const coinBD = basDroit.concat([[1, 1]]);
  const coinHG = rev(coinHD.map(mir));
  const coinBG = rev(coinBD.map(mir));
  return [coinHG, coinHD, coinBD, coinBG, centre].map(simplifie);
}

module.exports = {
  key: 'seville',
  nom: 'Séville',
  origine: "Sebka, réseau d'arcs lobés entrecroisés du décor almohade, à Séville et à Marrakech au XIIe siècle.",
  ordre: 3,
  pieces() {
    const T = [0.5, 0], R = [1, 0.5];
    // point de la diagonale T -> R à la fraction f, rentré de d vers le centre de la cellule
    const sur = (f, d) => [T[0] + f * 0.5 - d / Math.SQRT2, T[1] + f * 0.5 + d / Math.SQRT2];
    const a = sur(DEBUT, RENTRE), m = sur(0.5, REDENT), b = sur(1 - DEBUT, RENTRE);
    // Flèche des lobes : l'arc quitte la droite à l'horizontale (et arrive à la verticale près
    // de R), si bien que les bras des coins du haut ne s'étranglent jamais le long des bords.
    const c = Math.hypot(m[0] - a[0], m[1] - a[1]);
    const corde = Math.atan2(m[1] - a[1], m[0] - a[0]); // pente de la corde du premier lobe
    const h = (c / 2) * Math.tan(corde / 2);
    const s = [T].concat(lobe(a, m, h, N), lobe(m, b, h, N), [R]);
    return reseau(s);
  },
};
