// Kairouan : rosace à huit pétales inscrite dans le carré, d'après les rosaces en panneaux carrés
// de la façade sculptée de la mosquée des Trois Portes (866).
// Les quatre pétales des axes touchent le milieu des côtés par leur pointe, si bien que deux rosaces
// voisines se touchent pointe contre pointe. Les quatre pétales des diagonales s'arrêtent plus tôt.
// Les flancs sont des courbes de Bézier : presque droits au départ du creux, pleins vers la pointe.
// Les coins sont des écoinçons concaves. À chaque sommet de la grille, les quatre coins voisins
// forment un coussin trapu à quatre pointes fines entre les rosaces. Les pointes fines viennent du
// contact pointe contre pointe, le corps trapu des pétales diagonaux courts : on évite ainsi les
// bras évasés ou longs d'une croix.
const g = require('../geom');

const D = Math.PI / 180;
const C = [0.5, 0.5];
const P = {
  rn: 0.33, // rayon des creux entre pétales
  Ra: 0.5, // pointe des pétales axiaux : exactement au milieu du côté
  Rd: 0.44, // pointe des pétales diagonaux
  tw: 22.5, // angle du creux depuis l'axe, en degrés (pétales axiaux et diagonaux de même ouverture)
  // flancs : angle de départ au creux (depuis la corde, en degrés), demi-angle à la pointe
  // (depuis l'axe du pétale), longueur des poignées en fraction de la corde
  axial: { dN: 8, phi: 72, a: 0.45, b: 0.32 },
  diagonal: { dN: 8, phi: 60, a: 0.45, b: 0.34 },
  n: 14, // points par flanc
};

function bezier(P0, P1, P2, P3, n) {
  const out = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n, u = 1 - t;
    out.push([
      u * u * u * P0[0] + 3 * u * u * t * P1[0] + 3 * u * t * t * P2[0] + t * t * t * P3[0],
      u * u * u * P0[1] + 3 * u * u * t * P1[1] + 3 * u * t * t * P2[1] + t * t * t * P3[1],
    ]);
  }
  return out;
}

// Flanc du creux N à la pointe T d'un pétale d'axe `axe` (radians), bombé vers l'extérieur du pétale.
function flanc(N, T, axe, f) {
  const L = Math.hypot(T[0] - N[0], T[1] - N[1]);
  const e = [(T[0] - N[0]) / L, (T[1] - N[1]) / L];
  const ax = [Math.cos(axe), Math.sin(axe)];
  // l'arrivée fait un demi-angle phi avec l'axe : on le traduit en écart depuis la corde
  const corde = Math.acos(Math.abs(e[0] * ax[0] + e[1] * ax[1])) / D;
  const dT = f.phi - corde;
  // normale à la corde tournée vers le côté du creux, loin de l'axe du pétale
  let nn = [-e[1], e[0]];
  const cote = (N[0] - C[0]) * -ax[1] + (N[1] - C[1]) * ax[0];
  if (Math.sign(nn[0] * -ax[1] + nn[1] * ax[0]) !== Math.sign(cote)) nn = [-nn[0], -nn[1]];
  const dir = (deg) => [Math.cos(deg * D) * e[0] + Math.sin(deg * D) * nn[0], Math.cos(deg * D) * e[1] + Math.sin(deg * D) * nn[1]];
  const u1 = dir(f.dN), u2 = dir(-dT);
  const P1 = [N[0] + f.a * L * u1[0], N[1] + f.a * L * u1[1]];
  const P2 = [T[0] - f.b * L * u2[0], T[1] - f.b * L * u2[1]];
  return bezier(N, P1, P2, T, P.n);
}

// Contour complet de la rosace, angles croissants depuis la pointe est, avec l'indice des quatre
// pointes axiales (0 : est, 1 : sud, 2 : ouest, 3 : nord). On trace un huitième (de la pointe est à
// la pointe diagonale sud-est), on le complète par symétrie diagonale, puis par quarts de tour.
function rosace() {
  const TA = g.polar(C[0], C[1], P.Ra, 0);
  const N = g.polar(C[0], C[1], P.rn, P.tw * D);
  const TD = g.polar(C[0], C[1], P.Rd, 45 * D);
  const huitieme = flanc(N, TA, 0, P.axial).reverse(); // TA -> N
  huitieme.push(...flanc(N, TD, 45 * D, P.diagonal).slice(1)); // N -> TD
  const miroir = huitieme.slice(0, -1).reverse().map(([x, y]) => [y, x]); // TD -> pointe sud
  const quart = huitieme.concat(miroir);
  quart.pop(); // la pointe sud ouvre le quart suivant
  const pts = [], pointe = [];
  for (let q = 0; q < 4; q++) {
    pointe.push(pts.length);
    pts.push(...(q === 0 ? quart.map((p) => p.slice()) : g.rotQ(quart, q)));
  }
  return { pts, pointe };
}

// Découpe d'un polygone par le carré unité (Sutherland-Hodgman, une arête après l'autre).
function dansLeCarre(poly) {
  const cotes = [
    [(p) => p[1] >= 0, (a, b) => [a[0] + ((0 - a[1]) / (b[1] - a[1])) * (b[0] - a[0]), 0]],
    [(p) => p[0] <= 1, (a, b) => [1, a[1] + ((1 - a[0]) / (b[0] - a[0])) * (b[1] - a[1])]],
    [(p) => p[1] <= 1, (a, b) => [a[0] + ((1 - a[1]) / (b[1] - a[1])) * (b[0] - a[0]), 1]],
    [(p) => p[0] >= 0, (a, b) => [0, a[1] + ((0 - a[0]) / (b[0] - a[0])) * (b[1] - a[1])]],
  ];
  let out = poly;
  for (const [dedans, coupe] of cotes) {
    const inp = out; out = [];
    for (let i = 0; i < inp.length; i++) {
      const a = inp[i], b = inp[(i + 1) % inp.length];
      if (dedans(a)) out.push(a);
      if (dedans(a) !== dedans(b)) out.push(coupe(a, b));
    }
  }
  return out.map(([x, y]) => [Math.min(1, Math.max(0, x)), Math.min(1, Math.max(0, y))]);
}

module.exports = {
  key: 'rosace',
  nom: 'Kairouan',
  origine: "Rosace à huit pétales dans un carré, d'après le décor sculpté de la mosquée des Trois Portes, Kairouan (866).",
  ordre: 5,
  pieces() {
    const { pts, pointe } = rosace();
    const centre = dansLeCarre(pts);
    // Coin haut-gauche : le contour de la pointe ouest à la pointe nord, fermé par le coin du carreau.
    // Les pointes axiales tombent sur les bords ; on garde la part du contour qui reste dans le carré.
    const arc = pts.slice(pointe[2], pointe[3] + 1);
    const eps = 1e-9;
    let i = 0;
    while (arc[i][0] < -eps) i++;
    let yW;
    if (i === 0) { yW = arc[0][1]; i = 1; } else {
      const a = arc[i - 1], b = arc[i];
      yW = a[1] + ((0 - a[0]) / (b[0] - a[0])) * (b[1] - a[1]);
    }
    let k = i;
    while (k < arc.length && arc[k][1] > eps) k++;
    let xN;
    if (k >= arc.length) { k = arc.length - 1; xN = arc[k][0]; } else {
      const c = arc[k - 1], d = arc[k];
      xN = c[0] + ((0 - c[1]) / (d[1] - c[1])) * (d[0] - c[0]);
    }
    const hautGauche = [[0, 0], [0, yW]].concat(arc.slice(i, k)).concat([[xN, 0]]);
    return g.corners(hautGauche).concat([centre]);
  },
};
