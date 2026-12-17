// Accords de couleurs : analyse d'une tenue et explication en français.
// Aucune dépendance : utilisable dans le navigateur, dans Node et côté serveur.

// Couleurs nommées reconnues dans les titres produits (sources réelles).
// L'ordre compte : les noms composés passent avant les noms simples.
export const NUANCIER = [
  ['bleu marine', '#22304A'], ['marine', '#22304A'], ['bleu nuit', '#1E2A44'],
  ['bleu ciel', '#A9C4DE'], ['bleu canard', '#1F5F66'], ['bleu', '#3E5F8A'],
  ['vert sauge', '#A9B79F'], ['sauge', '#A9B79F'], ['vert olive', '#6B6B3A'], ['olive', '#6B6B3A'],
  ['kaki', '#6E6A45'], ['vert émeraude', '#1F6B52'], ['émeraude', '#1F6B52'], ['vert', '#4F7A5A'],
  ['bordeaux', '#5E1F2B'], ['prune', '#5A2D4A'], ['aubergine', '#4A2A40'], ['lie de vin', '#5B2A36'],
  ['rose poudré', '#E3C4BE'], ['vieux rose', '#C48F8B'], ['rose', '#D99AA5'], ['fuchsia', '#B8326B'],
  ['rouge', '#A3282E'], ['terracotta', '#B5603F'], ['terre cuite', '#9A3F24'], ['rouille', '#9A4A24'],
  ['brique', '#8E3B2A'], ['corail', '#D9735E'], ['orange', '#D9822B'], ['moutarde', '#C99A2E'],
  ['ocre', '#B7862F'], ['jaune', '#E2C454'], ['camel', '#B88A5A'], ['cognac', '#8A5A3B'],
  ['caramel', '#A86F3E'], ['chocolat', '#4E3226'], ['marron', '#5C3D2E'], ['taupe', '#8B7D70'],
  ['beige', '#D8C7AE'], ['sable', '#E4D5BF'], ['crème', '#F1E8D6'], ['écru', '#EFE6D2'],
  ['ivoire', '#F3EDE0'], ['blanc', '#F7F5F0'], ['blanche', '#F7F5F0'], ['gris clair', '#C9C6C1'], ['anthracite', '#3A3A3C'],
  ['gris', '#8F8C88'], ['noir', '#1E1C1B'], ['lavande', '#B8A9CF'], ['lilas', '#C3A9C9'],
  ['violet', '#5E3F78'], ['mauve', '#9C7A97'], ['menthe', '#B5D6C3'], ['turquoise', '#3FA3A0'],
  ['pétrole', '#1E4F5A'], ['denim', '#4A6582'], ['doré', '#C8A04A'], ['argent', '#B8B8B8'],
];

export function hexVersHsl(hex) {
  const n = parseInt(hex.replace('#', ''), 16);
  const r = ((n >> 16) & 255) / 255, g = ((n >> 8) & 255) / 255, b = (n & 255) / 255;
  const max = Math.max(r, g, b), min = Math.min(r, g, b), l = (max + min) / 2;
  let h = 0, s = 0;
  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    if (max === r) h = (g - b) / d + (g < b ? 6 : 0);
    else if (max === g) h = (b - r) / d + 2;
    else h = (r - g) / d + 4;
    h *= 60;
  }
  return { h, s, l };
}

// Neutres : noirs, blancs, gris, beiges, sables, camels désaturés, marine très sombre.
export function estNeutre(hex) {
  const { h, s, l } = hexVersHsl(hex);
  if (l < 0.2 || l > 0.9) return true;
  if (s < 0.15) return true;
  if (h >= 20 && h <= 55 && s < 0.6 && l > 0.6) return true; // beiges, sables, écrus
  if (h >= 10 && h <= 45 && s < 0.5 && l < 0.42) return true; // bruns : cognac, chocolat
  if (h >= 25 && h <= 45 && s < 0.45 && l < 0.6) return true; // camels
  if (h >= 200 && h <= 235 && l < 0.3) return true; // marine
  return false;
}

function ecartTeinte(a, b) {
  const d = Math.abs(a - b) % 360;
  return d > 180 ? 360 - d : d;
}

// Surface visuelle de chaque type de pièce, pour la règle 60/30/10.
const SURFACE = { robe: 6, abaya: 6, manteau: 5, gilet: 4, kimono: 4, bas: 4, haut: 3, accessoire: 1, chaussures: 1 };

/**
 * Note l'accord de couleurs d'une liste de pièces { couleur: { nom, hex }, categorie }.
 * Renvoie { note (0 à 1), accord, explication, repartition }.
 */
export function analyserCouleurs(pieces) {
  const parCouleur = new Map();
  for (const p of pieces) {
    const cle = p.couleur.hex.toUpperCase();
    const actuel = parCouleur.get(cle) || { ...p.couleur, surface: 0 };
    actuel.surface += SURFACE[p.categorie] ?? 2;
    parCouleur.set(cle, actuel);
  }
  const couleurs = [...parCouleur.values()].sort((a, b) => b.surface - a.surface);
  const total = couleurs.reduce((s, c) => s + c.surface, 0);
  const repartition = couleurs.map(c => ({ nom: c.nom, hex: c.hex, part: Math.round((c.surface / total) * 100) }));

  const vives = couleurs.filter(c => !estNeutre(c.hex));
  const hsl = vives.map(c => hexVersHsl(c.hex));
  let note, accord;

  if (vives.length === 0) {
    note = 0.8; accord = 'Tout en neutres';
  } else if (vives.length === 1) {
    note = 0.92; accord = 'Neutres et une couleur';
  } else {
    let maxEcart = 0;
    for (let i = 0; i < hsl.length; i++)
      for (let j = i + 1; j < hsl.length; j++) maxEcart = Math.max(maxEcart, ecartTeinte(hsl[i].h, hsl[j].h));
    if (maxEcart <= 35) { note = 0.95; accord = 'Camaïeu'; }
    else if (vives.length === 2 && maxEcart >= 150) { note = 0.82; accord = 'Complémentaires'; }
    else if (vives.length === 2 && maxEcart <= 70) { note = 0.78; accord = 'Couleurs voisines'; }
    else if (vives.length === 3 && maxEcart >= 100) { note = 0.5; accord = 'Trois couleurs fortes'; }
    else { note = 0.4; accord = 'Contraste risqué'; }
    // Deux couleurs vives très saturées se battent : on pénalise.
    const saturees = hsl.filter(c => c.s > 0.6 && c.l > 0.3 && c.l < 0.7).length;
    if (saturees >= 2 && accord !== 'Camaïeu') note -= 0.15;
  }

  // Un peu de contraste de clarté rend la tenue plus lisible.
  const clartes = couleurs.map(c => hexVersHsl(c.hex).l);
  const amplitude = Math.max(...clartes) - Math.min(...clartes);
  if (couleurs.length > 1 && amplitude < 0.12 && accord !== 'Camaïeu') note -= 0.08;

  // Plus de quatre couleurs différentes : trop chargé.
  if (couleurs.length > 4) note -= 0.15;

  note = Math.max(0, Math.min(1, note));
  return { note, accord, repartition, explication: expliquer(accord, repartition) };
}

function expliquer(accord, rep) {
  const [a, b, c] = rep;
  const noms = rep.map(r => r.nom.toLowerCase());
  switch (accord) {
    case 'Tout en neutres':
      return `Une base ${noms.join(', ')} : intemporel et facile à porter. Ajoute un foulard ou un sac coloré si tu veux un point d'intérêt.`;
    case 'Neutres et une couleur': {
      const vive = rep.find(r => !estNeutre(r.hex));
      return `Le ${vive.nom.toLowerCase()} est la seule couleur, les neutres le mettent en valeur. C'est l'accord le plus sûr pour être élégante sans effort.`;
    }
    case 'Camaïeu':
      return `Des nuances d'une même famille : ${noms.join(', ')}. L'effet est doux et raffiné, la silhouette paraît allongée.`;
    case 'Complémentaires':
      return `${cap(noms[0])} et ${noms[1]} s'opposent sur le cercle chromatique : contraste vivant. Garde la couleur la plus forte en petite touche.`;
    case 'Couleurs voisines':
      return `${cap(noms[0])} et ${noms[1]} sont voisines sur le cercle chromatique : accord harmonieux et chaleureux.`;
    default:
      if (a && b && c) return `${cap(a.nom)} domine (${a.part} %), ${b.nom.toLowerCase()} soutient (${b.part} %), ${c.nom.toLowerCase()} fait la touche (${c.part} %). Plusieurs couleurs fortes : à réserver aux tenues de fête.`;
      return `Mélange de couleurs fortes : à porter avec assurance.`;
  }
}

const cap = s => s.charAt(0).toUpperCase() + s.slice(1);

// Retrouve une couleur nommée dans un texte libre (titre produit).
export function couleurDepuisTexte(texte) {
  const t = ` ${texte.toLowerCase()} `;
  for (const [nom, hex] of NUANCIER) {
    const re = new RegExp(`[^a-zàâçéèêëîïôûùüÿ]${nom}(e|s|es)?[^a-zàâçéèêëîïôûùüÿ]`);
    if (re.test(t)) return { nom: cap(nom), hex };
  }
  return null;
}
