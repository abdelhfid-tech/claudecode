// Boutiques préférées de l'utilisatrice et tunnel de sortie.
// Les favorites servent uniquement à faire passer ces enseignes devant dans les tenues et les
// recherches : Ourlet n'est pas un portail de raccourcis. On ne sort de l'app que depuis un produit
// précis, dans un nouvel onglet où l'utilisatrice est déjà connectée (aucun identifiant stocké),
// et toujours par /api/sortie, qui ajoute le lien affilié quand il existe et compte le clic.

// Boutiques connues en France.
export const BOUTIQUES = [
  { id: 'zalando', nom: 'Zalando', domaine: 'zalando.fr' },
  { id: 'laredoute', nom: 'La Redoute', domaine: 'laredoute.fr' },
  { id: 'amazon', nom: 'Amazon', domaine: 'amazon.fr' },
  { id: 'asos', nom: 'ASOS', domaine: 'asos.com' },
  { id: 'hm', nom: 'H&M', domaine: 'hm.com' },
  { id: 'zara', nom: 'Zara', domaine: 'zara.com' },
  { id: 'uniqlo', nom: 'Uniqlo', domaine: 'uniqlo.com' },
  { id: 'mango', nom: 'Mango', domaine: 'mango.com' },
  { id: 'kiabi', nom: 'Kiabi', domaine: 'kiabi.com' },
  { id: 'shein', nom: 'Shein', domaine: 'shein.com' },
  { id: 'vinted', nom: 'Vinted', domaine: 'vinted.fr', occasion: true },
  { id: 'leboncoin', nom: 'Leboncoin', domaine: 'leboncoin.fr', occasion: true },
];

// Sites vers lesquels la redirection part sans page d'avertissement.
export const DOMAINES_SURS = [...BOUTIQUES.map(b => b.domaine), 'dealabs.com', 'google.com', 'google.fr', 'aliexpress.com', 'awin1.com'];

export const domaineDe = url => { try { return new URL(url).hostname.toLowerCase().replace(/^www\d?\./, ''); } catch { return ''; } };
const sousDomaine = (d, base) => d === base || d.endsWith(`.${base}`);
export const domaineSur = d => DOMAINES_SURS.some(base => sousDomaine(d, base));

/** Nettoie une saisie libre (« www.Exemple.fr/robes ») en domaine (« exemple.fr »), ou null. */
export function normaliserDomaine(saisie) {
  const s = String(saisie ?? '').trim().toLowerCase();
  if (!s) return null;
  const d = domaineDe(/^https?:\/\//.test(s) ? s : `https://${s}`);
  return /^[a-z0-9-]+(\.[a-z0-9-]+)+$/.test(d) && d.length <= 80 ? d : null;
}

/** Boutique (connue ou ajoutée) correspondant à un domaine. */
export const boutiqueDe = domaine => BOUTIQUES.find(b => sousDomaine(domaine, b.domaine))
  ?? { id: domaine, nom: domaine, domaine };

/** Le produit vient-il d'une boutique préférée ? (domaine du lien, ou nom de l'enseigne) */
export function estFavorite(produit, domaines = []) {
  if (!domaines.length) return false;
  const d = domaineDe(produit.url ?? '');
  const enseigne = String(produit.enseigne ?? '').toLowerCase();
  return domaines.some(f => (d && sousDomaine(d, f)) || enseigne === boutiqueDe(f).nom.toLowerCase());
}

/** Lien du tunnel : tout passe par /api/sortie quand le serveur Ourlet est là. */
export function lienTunnel(url, { produit = '', nom = '', origine = 'produit', serveur = true } = {}) {
  // Seulement pour un produit précis : pas de lien vers l'accueil d'un site.
  if (!url) return null;
  if (!serveur) return url;
  const p = new URLSearchParams({ u: url, o: origine });
  if (produit) p.set('p', produit);
  if (nom) p.set('n', nom.slice(0, 90));
  return `api/sortie?${p}`;
}
