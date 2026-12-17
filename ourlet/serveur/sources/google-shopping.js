// Google Shopping via SerpApi (Google n'offre pas d'API publique de recherche produits).
// Clé à créer sur https://serpapi.com puis à mettre dans la variable SERPAPI_KEY.
// Chaque appel consomme une recherche du forfait : le serveur met les réponses en cache.

export const id = 'google-shopping';
export const nom = 'Google Shopping';
export const configuree = () => Boolean(process.env.SERPAPI_KEY);

const prixDepuis = v => (typeof v === 'number' ? v : Number(String(v ?? '').replace(/[^\d,.]/g, '').replace(',', '.')) || null);

export async function chercher(requete, { signal } = {}) {
  const url = new URL('https://serpapi.com/search.json');
  url.search = new URLSearchParams({
    engine: 'google_shopping', q: requete, gl: 'fr', hl: 'fr', google_domain: 'google.fr',
    api_key: process.env.SERPAPI_KEY,
  });
  const r = await fetch(url, { signal });
  if (!r.ok) throw new Error(`SerpApi HTTP ${r.status}`);
  const data = await r.json();
  return (data.shopping_results ?? []).map(x => ({
    source: id,
    idSource: x.product_id ?? x.position,
    titre: x.title,
    description: [x.snippet, ...(x.extensions ?? [])].filter(Boolean).join(' '),
    prix: prixDepuis(x.extracted_price ?? x.price),
    prixAvant: prixDepuis(x.extracted_old_price ?? x.old_price),
    enseigne: x.source,
    url: x.link ?? x.product_link,
    image: x.thumbnail,
    livraison: [x.delivery, ...(x.extensions ?? [])].filter(Boolean).join(' · '),
    etat: x.second_hand_condition ? 'occasion' : undefined,
  })).filter(x => x.prix);
}
