// Silhouettes SVG des pièces (viewBox 0 0 80 120), coloriées avec la couleur du produit.
// Elles remplacent les photos tant qu'une source ne fournit pas d'image.

const F = {
  robeML: 'M30 10 h20 l16 8 l8 50 h-10 l-6 -34 l10 78 h-56 l10 -78 l-6 34 h-10 l8 -50 z',
  hautML: 'M28 12 h24 l16 6 l8 52 h-10 l-6 -38 v48 h-40 v-48 l-6 38 h-10 l8 -52 z',
  hautLongML: 'M28 10 h24 l16 6 l8 54 h-10 l-6 -38 v70 h-40 v-70 l-6 38 h-10 l8 -54 z',
  coucheML: 'M26 8 h28 l18 10 l6 56 h-10 l-6 -40 v80 h-40 v-80 l-6 40 h-10 l6 -56 z',
  ouverture: ' M40 9 v104',
  robe: 'M30 10 h20 l4 8 l14 6 l-4 22 l-8 -3 l8 74 h-60 l8 -74 l-8 3 l-4 -22 l14 -6 z',
  robeCourte: 'M30 10 h20 l4 8 l14 6 l-4 22 l-8 -3 l6 44 h-52 l6 -44 l-8 3 l-4 -22 l14 -6 z',
  haut: 'M28 12 h24 l18 8 l-5 30 l-8 -3 v40 h-34 v-40 l-8 3 l-5 -30 z',
  hautLong: 'M28 10 h24 l18 8 l-5 30 l-8 -3 v62 h-34 v-62 l-8 3 l-5 -30 z',
  pantalon: 'M20 8 h40 l8 104 h-24 l-4 -72 l-4 72 h-24 z',
  jupe: 'M26 8 h28 l16 104 h-60 z',
  gilet: 'M26 8 h28 l18 10 l-6 30 l-6 -2 v72 h-14 v-86 l-6 0 v86 h-14 v-72 l-6 2 l-6 -30 z',
  manteau: 'M26 8 h28 l18 10 l-6 30 l-6 -2 v76 h-40 v-76 l-6 2 l-6 -30 z',
  sac: 'M18 54 q22 -36 44 0 M12 54 h56 v48 h-56 z',
  foulard: 'M14 30 q26 -16 52 0 l-10 30 q-16 10 -32 0 z M30 60 l-6 46 l14 -10 z',
  chaussures: 'M10 80 q8 -16 24 -10 l26 14 q12 6 10 16 h-60 z',
};

export function forme(p) {
  const ml = p.manches === 'longues';
  const long = ['cuisse', 'genou', 'mollet', 'cheville'].includes(p.longueur);
  switch (p.categorie) {
    case 'robe': return ['genou', 'cuisse'].includes(p.longueur) ? F.robeCourte : ml ? F.robeML : F.robe;
    case 'haut': return ml ? (long ? F.hautLongML : F.hautML) : long ? F.hautLong : F.haut;
    case 'bas': return p.type === 'pantalon' ? F.pantalon : F.jupe;
    case 'gilet': case 'kimono': return (ml ? F.coucheML : F.gilet) + F.ouverture;
    case 'manteau': return ml ? F.coucheML + F.ouverture : F.manteau;
    case 'ensemble': case 'maillot': return F.hautLongML + ' M26 86 h28 l6 26 h-14 l-6 -18 l-6 18 h-14 z';
    case 'chaussures': return F.chaussures;
    case 'accessoire': return p.type === 'foulard' ? F.foulard : F.sac;
    default: return F.haut;
  }
}

/** Contour légèrement plus sombre que le remplissage, pour les teintes claires. */
export function contour(hex) {
  const n = parseInt(hex.slice(1), 16);
  const f = c => Math.max(0, Math.round(c * 0.8)).toString(16).padStart(2, '0');
  return `#${f(n >> 16)}${f((n >> 8) & 255)}${f(n & 255)}`;
}

export function svgPiece(p, largeur = 60) {
  const h = Math.round(largeur * 1.5);
  return `<svg width="${largeur}" height="${h}" viewBox="0 0 80 120" aria-hidden="true"><path d="${forme(p)}" fill="${p.couleur.hex}" stroke="${contour(p.couleur.hex)}" stroke-width="1.5" stroke-linejoin="round"/></svg>`;
}
