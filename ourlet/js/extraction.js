// Transforme un produit brut (titre, description, prix) venu d'une source réelle
// en produit normalisé : catégorie, longueur, manches, coupe, couleur, opacité.
// Les règles sont des mots-clés français ; elles se trompent parfois (risque R2),
// d'où le champ `confiance` et la vérification humaine prévue au prototype.

import { couleurDepuisTexte } from './couleurs.js';
import { lireLivraison, etatDepuisTexte } from './livraison.js';
import { taillesDepuisTexte } from './contexte.js';

const TYPES = [
  // [mot-clé, type, catégorie, longueur par défaut, manches par défaut]
  ['burkini', 'maillot', 'maillot', 'cheville', 'longues'],
  ['maillot de bain couvrant', 'maillot', 'maillot', 'cheville', 'longues'],
  ['ensemble de sport', 'ensemble sport', 'ensemble', 'cheville', 'longues'],
  ['ensemble 2 pièces', 'ensemble', 'ensemble', 'cheville', 'longues'],
  ['ensemble deux pièces', 'ensemble', 'ensemble', 'cheville', 'longues'],
  ['combinaison', 'combinaison', 'ensemble', 'cheville', null],
  ['jilbab', 'jilbab', 'robe', 'cheville', 'longues'],
  ['sous-pull', 'sous-pull', 'haut', 'hanche', 'longues'],
  ['bonnet sous-foulard', 'bonnet', 'accessoire', null, null],
  ['sous-foulard', 'bonnet', 'accessoire', null, null],
  ['abaya', 'robe', 'robe', 'cheville', 'longues'],
  ['robe', 'robe', 'robe', 'genou', null],
  ['tunique', 'tunique', 'haut', 'cuisse', null],
  ['chemise', 'chemise', 'haut', 'hanche', 'longues'],
  ['blouse', 'blouse', 'haut', 'hanche', null],
  ['pull', 'pull', 'haut', 'hanche', 'longues'],
  ['sweat', 'pull', 'haut', 'hanche', 'longues'],
  ['t-shirt', 'tee-shirt', 'haut', 'hanche', 'courtes'],
  ['tee-shirt', 'tee-shirt', 'haut', 'hanche', 'courtes'],
  ['top', 'top', 'haut', 'hanche', null],
  ['pantalon', 'pantalon', 'bas', 'cheville', null],
  ['jean', 'pantalon', 'bas', 'cheville', null],
  ['legging', 'pantalon', 'bas', 'cheville', null],
  ['jupe', 'jupe', 'bas', 'genou', null],
  ['gilet', 'gilet', 'gilet', 'hanche', 'longues'],
  ['cardigan', 'gilet', 'gilet', 'hanche', 'longues'],
  ['kimono', 'kimono', 'kimono', 'genou', '3/4'],
  ['manteau', 'manteau', 'manteau', 'genou', 'longues'],
  ['trench', 'trench', 'manteau', 'genou', 'longues'],
  ['veste', 'veste', 'manteau', 'hanche', 'longues'],
  ['blazer', 'veste', 'manteau', 'hanche', 'longues'],
  ['doudoune', 'manteau', 'manteau', 'hanche', 'longues'],
  ['foulard', 'foulard', 'accessoire', null, null],
  ['écharpe', 'foulard', 'accessoire', null, null],
  ['hijab', 'foulard', 'accessoire', null, null],
  ['sac', 'sac', 'accessoire', null, null],
  ['pochette', 'pochette', 'accessoire', null, null],
  ['basket', 'baskets', 'chaussures', null, null],
  ['bottine', 'bottines', 'chaussures', null, null],
  ['mocassin', 'mocassins', 'chaussures', null, null],
  ['ballerine', 'ballerines', 'chaussures', null, null],
  ['escarpin', 'escarpins', 'chaussures', null, null],
];

// Délimiteurs de mots qui tiennent compte des accents (\b ne les connaît pas).
const mots = alternatives => new RegExp(`(?<![a-zà-ÿ])(${alternatives})(?![a-zà-ÿ])`);

const LONGUEURS = [
  [mots('mi-longue|midi|mollet'), 'mollet'],
  [mots('maxi|longue|long|cheville|ras du sol'), 'cheville'],
  [mots('genou|genoux'), 'genou'],
  [mots('mini|courte|court'), 'cuisse'],
];
const MANCHES = [
  [/sans manches?|bretelles?|dos nu/, 'sans'],
  [/manches? courtes?/, 'courtes'],
  [/manches? 3\/4|manches? trois[- ]quarts?|manches? mi-longues?/, '3/4'],
  [/manches? longues?|manches? ballon|manches? bouffantes?/, 'longues'],
];
const AJUSTE = mots('moulante?|ajustée?|slim|skinny|près du corps|bodycon|gainante?|legging');
const AMPLE = mots('ample|oversize|fluide|large|évasée?|palazzo|trapèze|loose');
const TRANSPARENT = mots('transparente?|résille|tulle|mesh|dentelle ajourée');
const FENTE = mots('fendue?|fente');
const DECOLLETE = /décolleté|dos nu|col v plongeant|cut[- ]?out/;

// Mot entier, au singulier ou au pluriel : « top » ne doit pas se lire dans « Topper ».
for (const t of TYPES) t[5] = mots(`${t[0]}(?:s|x)?`);

const HORS_CIBLE = mots('hommes?|garçons?|enfants?|bébés?|fille(?:tte)?s?|junior');

export function normaliserProduit(brut) {
  const texte = `${brut.titre} ${brut.description ?? ''}`.toLowerCase();
  const titre = brut.titre.toLowerCase();
  // « manches longues » ne dit rien de la longueur du vêtement : on l'ôte avant d'en juger.
  const titreLongueur = titre.replace(/manches?\s+[^\s,]+/g, '');
  if (titre.replace(/\[[^\]]*\]/g, '').trim().length < 8) return null; // titre vide ou réduit à « [App] »
  const t = TYPES.find(([, , , , , re]) => re.test(titre)) ?? TYPES.find(([, , , , , re]) => re.test(texte));
  if (!t) return null; // hors mode : on ignore
  // Articles pour hommes ou enfants : hors cible (sauf s'ils sont aussi dits « femme » ou « mixte »).
  // L'adresse du bon plan le dit parfois quand le titre l'oublie.
  const cible = `${titre} ${(brut.url ?? '').toLowerCase().replace(/[-_/]/g, ' ')}`;
  if (HORS_CIBLE.test(cible) && !/femmes?|mixte|unisexe/.test(cible)) return null;
  const [, type, categorie, longueurDefaut, manchesDefaut] = t;

  let longueur = longueurDefaut;
  if (longueur) {
    for (const [re, l] of LONGUEURS) if (re.test(titreLongueur)) { longueur = l; break; }
    // « pantalon court », « jupe longue » : le mot suit le type, on fait confiance au titre.
  }
  let manches = manchesDefaut;
  for (const [re, m] of MANCHES) if (re.test(texte)) { manches = m; break; }

  const coupe = AJUSTE.test(texte) ? 'ajustee' : AMPLE.test(texte) ? 'ample' : 'droite';
  const couleur = couleurDepuisTexte(texte) ?? { nom: 'Couleur non précisée', hex: '#B9AFA6' };

  // Indice de confiance : chaque attribut deviné plutôt que lu fait baisser la note.
  let confiance = 1;
  const aManches = ['robe', 'haut', 'gilet', 'manteau', 'kimono'].includes(categorie);
  if (!aManches) manches = null;
  if (categorie !== 'accessoire' && categorie !== 'chaussures') {
    if (aManches && manches === null) { manches = 'courtes'; confiance -= 0.3; } // prudence : on suppose le moins couvrant
    if (!LONGUEURS.some(([re]) => re.test(titreLongueur))) confiance -= 0.2;
  }
  if (couleur.nom === 'Couleur non précisée') confiance -= 0.2;

  return {
    id: `${brut.source}-${brut.idSource}`,
    source: brut.source,
    nom: brut.titre.trim(),
    type, categorie,
    couleur,
    prix: brut.prix,
    prixAvant: brut.prixAvant && brut.prixAvant > brut.prix ? brut.prixAvant : null,
    enseigne: brut.enseigne ?? 'Boutique',
    longueur: categorie === 'accessoire' || categorie === 'chaussures' ? null : longueur,
    manches,
    coupe: categorie === 'accessoire' || categorie === 'chaussures' ? null : coupe,
    fendue: FENTE.test(texte),
    opaque: !TRANSPARENT.test(texte) && !DECOLLETE.test(texte) && !(FENTE.test(texte) && categorie === 'bas'),
    matiere: null,
    styles: devinerStyles(texte, couleur.hex),
    occasions: devinerOccasions(texte),
    url: brut.url ?? null,
    image: brut.image ?? null,
    confiance: Math.max(0, Math.round(confiance * 100) / 100),
    tailles: taillesDepuisTexte(`${brut.titre} ${brut.tailles ?? ''}`),
    coupes: [/grossesse|maternit/.test(texte) && 'grossesse', /allaitement/.test(texte) && 'allaitement'].filter(Boolean),
    etat: brut.etat ?? etatDepuisTexte(`${texte} ${brut.url ?? ''}`),
    livraison: { ...lireLivraison([brut.livraison, brut.titre, (brut.url ?? '').split('?')[0].replace(/[-_/]/g, ' ')].filter(Boolean).join(' · ')), texte: brut.livraison || null },
    majLe: brut.majLe ?? new Date().toISOString(),
  };
}

function devinerStyles(texte, hex) {
  const s = new Set();
  if (/satin|soie|crêpe|plissé|drapé|laine/.test(texte)) s.add('elegant');
  if (/maille|coton|jersey|sweat|jean|denim|basket/.test(texte)) s.add('decontracte');
  if (/ample|longue|maxi|oversize/.test(texte)) s.add('pudique');
  if (/uni|basique|essentiel|minimal/.test(texte) || /^#(1E1C1B|F7F5F0|D8C7AE|22304A|8F8C88)$/i.test(hex)) s.add('sobre');
  if (/imprimé|fleur|coloré|vif|fuchsia|jaune|orange/.test(texte)) s.add('colore');
  if (/sweat|hoodie|oversize|cargo|jean large|baskets|sneakers|streetwear/.test(texte)) s.add('urbain');
  return [...s];
}

function devinerOccasions(texte) {
  const o = new Set(['quotidien']);
  if (/soirée|fête|mariage|cérémonie|satin|paillette|doré/.test(texte)) o.add('fete');
  if (/bureau|tailleur|blazer|chemise|pinces|travail/.test(texte)) o.add('travail');
  if (/sport|running|fitness|yoga|randonnée/.test(texte)) { o.delete('quotidien'); o.add('sport'); }
  if (/maillot|burkini|plage|piscine/.test(texte)) { o.delete('quotidien'); o.add('plage'); }
  return [...o];
}
