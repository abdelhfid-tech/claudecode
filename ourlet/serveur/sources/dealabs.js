// Bons plans Dealabs via leurs flux RSS publics (gratuits, sans clé).
// L'adresse du flux se règle avec DEALABS_RSS ; par défaut le groupe mode.
// À vérifier au premier déploiement : l'adresse du groupe mode n'a pas pu être testée
// depuis l'environnement de développement (accès réseau bloqué vers dealabs.com).
// Les liens pointent vers la page Dealabs du bon plan, qui renvoie vers le marchand.

export const id = 'dealabs';
export const nom = 'Dealabs';
export const configuree = () => true;

const FLUX = () => process.env.DEALABS_RSS || 'https://www.dealabs.com/rss/groupe/mode-accessoires';

const entites = s => s
  .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
  .replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#0?39;/g, "'")
  .replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
const balise = (xml, nom) => { const m = xml.match(new RegExp(`<${nom}[^>]*>([\\s\\S]*?)</${nom}>`)); return m ? entites(m[1]) : ''; };
const attribut = (xml, nom, attr) => { const m = xml.match(new RegExp(`<${nom}[^>]*\\s${attr}="([^"]*)"`)); return m ? m[1] : ''; };
const prix = s => { const m = String(s).match(/(\d+(?:[.,]\d{1,2})?)\s?€/); return m ? Number(m[1].replace(',', '.')) : null; };

export function lireFlux(xml) {
  return [...xml.matchAll(/<item>([\s\S]*?)<\/item>/g)].map(([, item]) => {
    const titre = balise(item, 'title');
    const marchand = attribut(item, 'pepper:merchant', 'name');
    const p = prix(attribut(item, 'pepper:merchant', 'price')) ?? prix(titre);
    return {
      source: id,
      idSource: balise(item, 'guid').split('-').pop() || titre.slice(0, 40),
      titre: titre.replace(/\s*(?:[-–(]|à|a|dès)?\s*\d+(?:[.,]\d{1,2})?\s?€.*$/, '').trim() || titre,
      description: balise(item, 'description').slice(0, 400),
      prix: p,
      prixAvant: null, // Dealabs annonce un bon plan sans prix barré fiable
      enseigne: marchand || 'Bon plan Dealabs',
      url: balise(item, 'link'),
      image: attribut(item, 'media:content', 'url') || null,
      majLe: new Date(balise(item, 'pubDate') || Date.now()).toISOString(),
      bonPlan: true,
    };
  }).filter(x => x.prix);
}

// Le même flux sert à toutes les requêtes : on le relit au plus toutes les 30 minutes.
let memo = { le: 0, items: null };

export async function chercher(requete, { signal } = {}) {
  if (!memo.items || Date.now() - memo.le > 30 * 60 * 1000) {
    const r = await fetch(FLUX(), { signal, headers: { 'User-Agent': 'Ourlet/0.1 (+agrégateur de mode)' } });
    if (!r.ok) throw new Error(`Dealabs HTTP ${r.status}`);
    memo = { le: Date.now(), items: lireFlux(await r.text()) };
  }
  const tous = memo.items;
  // Le flux n'est pas filtrable : on garde les bons plans qui partagent un mot avec la requête,
  // ou tous les bons plans mode si rien ne correspond.
  const mots = requete.toLowerCase().split(/\s+/).filter(m => m.length > 3);
  const proches = tous.filter(x => mots.some(m => x.titre.toLowerCase().includes(m)));
  return proches.length ? proches : tous;
}
