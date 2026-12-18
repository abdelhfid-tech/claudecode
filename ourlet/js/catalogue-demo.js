// Catalogue de démonstration : produits et enseignes fictifs.
// Il sert tant qu'aucune source réelle (Awin, Google Shopping, Dealabs…) n'est branchée.
// Colonnes : id, nom, type, catégorie, couleur, hex, prix, prix avant promo (0 = pas de promo),
// enseigne, longueur, manches, coupe, matière, styles, occasions.

const L = [
  ['r1', 'Robe longue lin', 'robe', 'robe', 'Sauge', '#A9B79F', 49.9, 69.9, 'A', 'cheville', '3/4', 'ample', 'lin', 'sobre decontracte pudique', 'quotidien'],
  ['r2', 'Robe chemise maxi', 'robe', 'robe', 'Bleu marine', '#22304A', 59.9, 0, 'B', 'cheville', 'longues', 'droite', 'viscose', 'sobre elegant pudique', 'travail quotidien'],
  ['r3', 'Robe plissée satinée', 'robe', 'robe', 'Prune', '#5A2D4A', 79.9, 99.9, 'C', 'cheville', 'longues', 'ample', 'satin', 'elegant', 'fete'],
  ['r4', 'Robe trapèze maille', 'robe', 'robe', 'Taupe', '#8B7D70', 39.9, 0, 'A', 'mollet', 'longues', 'droite', 'maille', 'decontracte sobre', 'quotidien travail'],
  ['r5', 'Robe portefeuille fluide', 'robe', 'robe', 'Terracotta', '#B5603F', 45.9, 65.9, 'D', 'mollet', '3/4', 'ample', 'crêpe', 'colore elegant', 'quotidien fete'],
  ['r6', 'Robe longue ample à col montant', 'robe', 'robe', 'Noir', '#1E1C1B', 54.9, 0, 'B', 'cheville', 'longues', 'ample', 'crêpe', 'pudique sobre elegant', 'travail fete quotidien'],
  ['r7', 'Robe smockée imprimé fleuri', 'robe', 'robe', 'Vieux rose', '#C48F8B', 35.9, 49.9, 'E', 'cheville', 'longues', 'ample', 'coton', 'decontracte colore', 'quotidien'],
  ['r8', 'Robe pull côtelée', 'robe', 'robe', 'Camel', '#B88A5A', 42.9, 0, 'C', 'mollet', 'longues', 'ajustee', 'maille', 'decontracte', 'quotidien'],
  ['r9', 'Robe longue émeraude à manches ballon', 'robe', 'robe', 'Émeraude', '#1F6B52', 69.9, 89.9, 'D', 'cheville', 'longues', 'ample', 'satin', 'elegant colore', 'fete'],
  ['r10', 'Robe midi courte', 'robe', 'robe', 'Beige', '#D8C7AE', 29.9, 0, 'E', 'genou', 'courtes', 'droite', 'coton', 'decontracte', 'quotidien'],
  ['r11', 'Robe chemise rayée', 'robe', 'robe', 'Bleu ciel', '#A9C4DE', 44.9, 59.9, 'A', 'cheville', 'longues', 'droite', 'coton', 'sobre decontracte', 'travail quotidien'],

  ['h1', 'Tunique lin longue', 'tunique', 'haut', 'Écru', '#EFE6D2', 34.9, 46.9, 'A', 'cuisse', 'longues', 'ample', 'lin', 'sobre decontracte pudique', 'quotidien'],
  ['h2', 'Chemise oversize popeline', 'chemise', 'haut', 'Blanc', '#F7F5F0', 29.9, 0, 'B', 'cuisse', 'longues', 'ample', 'coton', 'sobre elegant', 'travail quotidien'],
  ['h3', 'Blouse lavallière', 'blouse', 'haut', 'Bordeaux', '#5E1F2B', 32.9, 44.9, 'C', 'hanche', 'longues', 'droite', 'crêpe', 'elegant', 'travail fete'],
  ['h4', 'Pull long col rond', 'pull', 'haut', 'Gris clair', '#C9C6C1', 27.9, 39.9, 'E', 'cuisse', 'longues', 'ample', 'maille', 'decontracte sobre pudique urbain', 'quotidien'],
  ['h5', 'Tunique fendue côtés', 'tunique', 'haut', 'Moutarde', '#C99A2E', 25.9, 0, 'D', 'genou', 'longues', 'ample', 'viscose', 'colore decontracte pudique', 'quotidien'],
  ['h6', 'Top manches courtes', 'tee-shirt', 'haut', 'Noir', '#1E1C1B', 9.9, 0, 'E', 'hanche', 'courtes', 'ajustee', 'coton', 'decontracte', 'quotidien'],
  ['h7', 'Chemise satinée longue', 'chemise', 'haut', 'Sable', '#E4D5BF', 39.9, 52.9, 'B', 'cuisse', 'longues', 'ample', 'satin', 'elegant sobre', 'travail fete'],
  ['h8', 'Pull col montant côtelé', 'pull', 'haut', 'Chocolat', '#4E3226', 24.9, 34.9, 'A', 'hanche', 'longues', 'ajustee', 'maille', 'sobre decontracte', 'quotidien travail'],
  ['h9', 'Tunique brodée', 'tunique', 'haut', 'Bleu canard', '#1F5F66', 37.9, 0, 'D', 'genou', 'longues', 'ample', 'coton', 'colore elegant pudique', 'fete quotidien'],
  ['h10', 'Blouse manches 3/4', 'blouse', 'haut', 'Rose poudré', '#E3C4BE', 22.9, 29.9, 'C', 'hanche', '3/4', 'droite', 'viscose', 'decontracte elegant', 'quotidien travail'],

  ['b1', 'Pantalon large fluide', 'pantalon', 'bas', 'Noir', '#1E1C1B', 27.9, 39.9, 'B', 'cheville', null, 'ample', 'crêpe', 'sobre elegant pudique', 'travail quotidien fete'],
  ['b2', 'Jupe plissée longue', 'jupe', 'bas', 'Bleu marine', '#22304A', 29.9, 49.9, 'C', 'cheville', null, 'ample', 'polyester', 'sobre elegant pudique', 'travail quotidien'],
  ['b3', 'Jupe midi lin', 'jupe', 'bas', 'Sable', '#E4D5BF', 32.9, 0, 'A', 'mollet', null, 'droite', 'lin', 'decontracte sobre', 'quotidien'],
  ['b4', 'Pantalon palazzo', 'pantalon', 'bas', 'Écru', '#EFE6D2', 34.9, 44.9, 'D', 'cheville', null, 'ample', 'viscose', 'elegant pudique', 'fete quotidien'],
  ['b5', 'Jean droit', 'pantalon', 'bas', 'Denim', '#4A6582', 39.9, 0, 'E', 'cheville', null, 'droite', 'denim', 'decontracte urbain', 'quotidien'],
  ['b6', 'Jupe satinée longue', 'jupe', 'bas', 'Vert olive', '#6B6B3A', 36.9, 52.9, 'B', 'cheville', null, 'ample', 'satin', 'elegant colore', 'fete'],
  ['b7', 'Legging gainant', 'pantalon', 'bas', 'Noir', '#1E1C1B', 14.9, 0, 'E', 'cheville', null, 'ajustee', 'jersey', 'decontracte', 'quotidien'],
  ['b8', 'Jupe longue en jean', 'jupe', 'bas', 'Denim', '#4A6582', 34.9, 0, 'A', 'cheville', null, 'droite', 'denim', 'decontracte pudique', 'quotidien'],
  ['b9', 'Pantalon à pinces', 'pantalon', 'bas', 'Taupe', '#8B7D70', 35.9, 45.9, 'C', 'cheville', null, 'droite', 'laine mélangée', 'sobre elegant', 'travail'],
  ['b10', 'Jupe portefeuille', 'jupe', 'bas', 'Terracotta', '#B5603F', 27.9, 0, 'D', 'mollet', null, 'ample', 'crêpe', 'colore', 'quotidien fete'],

  ['c1', 'Gilet long maille', 'gilet', 'gilet', 'Sable', '#E4D5BF', 29.9, 39.9, 'B', 'genou', 'longues', 'ample', 'maille', 'sobre decontracte pudique', 'quotidien travail'],
  ['c2', 'Manteau droit laine', 'manteau', 'manteau', 'Camel', '#B88A5A', 89.9, 129.9, 'C', 'mollet', 'longues', 'droite', 'laine', 'elegant sobre pudique', 'travail quotidien fete'],
  ['c3', 'Kimono fluide', 'kimono', 'kimono', 'Prune', '#5A2D4A', 32.9, 0, 'D', 'genou', '3/4', 'ample', 'viscose', 'elegant colore', 'fete quotidien'],
  ['c4', 'Blazer long', 'veste', 'manteau', 'Noir', '#1E1C1B', 54.9, 69.9, 'B', 'cuisse', 'longues', 'droite', 'crêpe', 'sobre elegant', 'travail'],
  ['c5', 'Trench long', 'trench', 'manteau', 'Beige', '#D8C7AE', 79.9, 99.9, 'A', 'mollet', 'longues', 'droite', 'coton', 'sobre elegant pudique', 'travail quotidien'],
  ['c6', 'Gilet court', 'gilet', 'gilet', 'Vieux rose', '#C48F8B', 19.9, 0, 'E', 'hanche', 'longues', 'droite', 'maille', 'decontracte', 'quotidien'],
  ['c7', 'Manteau long à capuche', 'manteau', 'manteau', 'Gris', '#8F8C88', 69.9, 0, 'D', 'cheville', 'longues', 'ample', 'laine mélangée', 'pudique decontracte sobre urbain', 'quotidien'],
  ['c8', 'Kimono lin', 'kimono', 'kimono', 'Vert sauge', '#A9B79F', 34.9, 44.9, 'A', 'mollet', 'longues', 'ample', 'lin', 'decontracte sobre pudique', 'quotidien'],

  ['a1', 'Sac besace cuir', 'sac', 'accessoire', 'Cognac', '#8A5A3B', 24.9, 34.9, 'C', null, null, null, 'cuir', 'sobre elegant decontracte pudique', 'quotidien travail'],
  ['a2', 'Foulard soie', 'foulard', 'accessoire', 'Terracotta', '#B5603F', 19.9, 0, 'D', null, null, null, 'soie', 'elegant colore', 'quotidien fete'],
  ['a3', 'Foulard jersey', 'foulard', 'accessoire', 'Sable', '#E4D5BF', 9.9, 12.9, 'E', null, null, null, 'jersey', 'sobre pudique decontracte', 'quotidien travail'],
  ['a4', 'Pochette dorée', 'pochette', 'accessoire', 'Doré', '#C8A04A', 22.9, 0, 'B', null, null, null, 'métal', 'elegant', 'fete'],
  ['a5', 'Cabas toile', 'sac', 'accessoire', 'Écru', '#EFE6D2', 14.9, 0, 'A', null, null, null, 'coton', 'decontracte sobre', 'quotidien'],
  ['a6', 'Foulard imprimé', 'foulard', 'accessoire', 'Bleu canard', '#1F5F66', 12.9, 17.9, 'C', null, null, null, 'viscose', 'colore decontracte pudique', 'quotidien'],
  ['a7', 'Sac seau', 'sac', 'accessoire', 'Noir', '#1E1C1B', 29.9, 39.9, 'B', null, null, null, 'cuir', 'sobre elegant pudique', 'travail fete'],
  ['a8', 'Foulard plissé', 'foulard', 'accessoire', 'Prune', '#5A2D4A', 11.9, 0, 'D', null, null, null, 'mousseline', 'elegant pudique', 'fete travail'],
  ['a9', 'Sac cabas', 'sac', 'accessoire', 'Bordeaux', '#5E1F2B', 34.9, 49.9, 'A', null, null, null, 'cuir', 'elegant colore', 'travail quotidien'],

  ['s1', 'Mocassins cuir', 'mocassins', 'chaussures', 'Noir', '#1E1C1B', 39.9, 59.9, 'B', null, null, null, 'cuir', 'sobre elegant pudique', 'travail quotidien'],
  ['s2', 'Baskets blanches', 'baskets', 'chaussures', 'Blanc', '#F7F5F0', 34.9, 0, 'E', null, null, null, 'cuir', 'decontracte sobre pudique urbain', 'quotidien'],
  ['s3', 'Bottines', 'bottines', 'chaussures', 'Cognac', '#8A5A3B', 49.9, 69.9, 'C', null, null, null, 'daim', 'elegant decontracte pudique', 'quotidien travail'],
  // Seconde main (Enseigne F, fictive) : pièces d'occasion en très bon état.
  ['o1', 'Robe longue plissée, très bon état', 'robe', 'robe', 'Bleu marine', '#22304A', 24, 0, 'F', 'cheville', 'longues', 'ample', 'polyester', 'sobre elegant pudique', 'quotidien travail fete'],
  ['o2', 'Manteau long laine, seconde main', 'manteau', 'manteau', 'Gris', '#8F8C88', 45, 0, 'F', 'mollet', 'longues', 'droite', 'laine', 'sobre elegant pudique', 'quotidien travail'],
  ['o3', 'Tunique brodée vintage', 'tunique', 'haut', 'Écru', '#EFE6D2', 15, 0, 'F', 'genou', 'longues', 'ample', 'coton', 'colore decontracte pudique', 'quotidien fete'],
  ['o4', 'Jupe longue velours, comme neuve', 'jupe', 'bas', 'Bordeaux', '#5E1F2B', 18, 0, 'F', 'cheville', null, 'ample', 'velours', 'elegant pudique', 'fete quotidien'],
  ['o5', 'Kimono soie, seconde main', 'kimono', 'kimono', 'Vert sauge', '#A9B79F', 22, 0, 'F', 'genou', '3/4', 'ample', 'soie', 'elegant sobre', 'fete quotidien'],
  ['o6', 'Sac cuir vintage', 'sac', 'accessoire', 'Cognac', '#8A5A3B', 19, 0, 'F', null, null, null, 'cuir', 'sobre elegant decontracte pudique', 'quotidien travail'],
  ['s4', 'Ballerines', 'ballerines', 'chaussures', 'Doré', '#C8A04A', 24.9, 0, 'D', null, null, null, 'synthétique', 'elegant colore', 'fete'],
  // Robe abaya, coupes grossesse et allaitement (16e colonne : coupes particulières).
  ['r12', 'Robe longue ample (abaya) fluide', 'abaya', 'robe', 'Sable', '#E4D5BF', 34.9, 44.9, 'E', 'cheville', 'longues', 'ample', 'crêpe', 'pudique sobre elegant', 'quotidien fete', 'grossesse'],
  ['r13', 'Robe de grossesse portefeuille', 'robe', 'robe', 'Bleu canard', '#1F5F66', 39.9, 0, 'A', 'cheville', 'longues', 'ample', 'jersey fluide', 'decontracte colore pudique', 'quotidien', 'grossesse allaitement'],
  ['h11', 'Chemise d\'allaitement boutonnée', 'chemise', 'haut', 'Rose poudré', '#E3C4BE', 27.9, 34.9, 'E', 'cuisse', 'longues', 'ample', 'coton', 'decontracte sobre colore', 'quotidien travail', 'allaitement grossesse'],
  ['b11', 'Pantalon de grossesse large', 'pantalon', 'bas', 'Bleu marine', '#22304A', 29.9, 0, 'A', 'cheville', null, 'ample', 'viscose', 'sobre decontracte pudique colore', 'quotidien travail', 'grossesse'],
  // Sport et plage, couvrants.
  ['e1', 'Ensemble de sport tunique longue', 'ensemble sport', 'ensemble', 'Noir', '#1E1C1B', 44.9, 59.9, 'E', 'cheville', 'longues', 'droite', 'polyester respirant', 'decontracte sobre pudique', 'sport'],
  ['e2', 'Ensemble de sport ample', 'ensemble sport', 'ensemble', 'Vert sauge', '#A9B79F', 39.9, 0, 'B', 'cheville', 'longues', 'ample', 'polyester respirant', 'decontracte pudique colore', 'sport'],
  ['s5', 'Baskets de running', 'baskets running', 'chaussures', 'Gris clair', '#C9C6C1', 49.9, 64.9, 'E', null, null, null, 'mesh', 'decontracte sobre pudique', 'sport'],
  ['m1', 'Maillot de bain couvrant trois pièces', 'maillot', 'maillot', 'Bleu marine', '#22304A', 49.9, 0, 'B', 'cheville', 'longues', 'ample', 'polyamide', 'pudique sobre decontracte', 'plage'],
  ['m2', 'Maillot de bain couvrant à jupette', 'maillot', 'maillot', 'Bleu canard', '#1F5F66', 39.9, 54.9, 'D', 'cheville', 'longues', 'droite', 'polyamide', 'pudique colore decontracte', 'plage'],
  // Urbain.
  ['h12', 'Sweat long oversize', 'sweat', 'haut', 'Gris', '#8F8C88', 29.9, 39.9, 'E', 'cuisse', 'longues', 'ample', 'molleton', 'urbain decontracte', 'quotidien'],
  ['h13', 'Hoodie long à capuche', 'sweat', 'haut', 'Noir', '#1E1C1B', 34.9, 0, 'B', 'cuisse', 'longues', 'ample', 'molleton', 'urbain decontracte', 'quotidien'],
  ['b12', 'Jean large taille haute', 'pantalon', 'bas', 'Denim', '#4A6582', 39.9, 49.9, 'A', 'cheville', null, 'ample', 'denim', 'urbain decontracte', 'quotidien'],
  ['b13', 'Pantalon cargo large', 'pantalon', 'bas', 'Kaki', '#6E6A45', 32.9, 0, 'E', 'cheville', null, 'ample', 'coton', 'urbain decontracte', 'quotidien'],
  ['a10', 'Sac de plage en paille', 'sac', 'accessoire', 'Beige', '#D8C7AE', 17.9, 0, 'A', null, null, null, 'paille', 'decontracte', 'plage'],
];

// Livraison fictive par enseigne : modes, prix, délais en jours ouvrés, seuil de gratuité.
const LIVRAISON = {
  A: { gratuitDes: 50, options: [['domicile', 4.9, 3, 5], ['relais', 2.9, 3, 6], ['magasin', 0, 2, 4]] },
  B: { gratuitDes: 60, options: [['domicile', 5.9, 2, 4], ['relais', 3.9, 3, 5], ['express', 9.9, 1, 1]] },
  C: { gratuitDes: 40, options: [['domicile', 3.9, 4, 7], ['relais', 0, 5, 8]] },
  D: { gratuitDes: null, options: [['domicile', 6.9, 5, 10], ['relais', 4.5, 6, 12]] },
  E: { gratuitDes: 25, options: [['domicile', 2.9, 2, 3], ['relais', 1.9, 2, 4], ['magasin', 0, 1, 2], ['express', 6.9, 1, 1]] },
  F: { gratuitDes: null, options: [['relais', 3.5, 3, 6], ['domicile', 5.5, 3, 5]] },
};
const livraisonDe = ens => ({
  gratuitDes: LIVRAISON[ens].gratuitDes,
  options: LIVRAISON[ens].options.map(([mode, prix, min, max]) => ({ mode, prix, min, max })),
  texte: null,
});

export const CATALOGUE_DEMO = L.map(([id, nom, type, categorie, cn, hex, prix, avant, ens, longueur, manches, coupe, matiere, styles, occ, coupes = '']) => ({
  id: `demo-${id}`,
  source: 'demo',
  nom, type, categorie,
  couleur: { nom: cn, hex },
  prix,
  prixAvant: avant || null,
  enseigne: `Enseigne ${ens}`,
  longueur, manches, coupe,
  opaque: true,
  matiere,
  styles: styles.split(' '),
  occasions: occ.split(' '),
  coupes: coupes ? coupes.split(' ') : [],
  url: null,
  image: null,
  etat: ens === 'F' ? 'occasion' : 'neuf',
  livraison: livraisonDe(ens),
}));
