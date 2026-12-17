// Couche de liens affiliés. Tout lien sortant passe par lienSortant() :
// le jour où un programme est rejoint, on remplit CONFIG et tous les liens basculent,
// sans toucher au reste de l'app.

export const CONFIG = {
  // Identifiant éditeur Awin (inscription faite, aucun programme rejoint pour l'instant).
  awin: { affid: '', programmes: { /* 'zalando.fr': '12345' : domaine marchand → awinmid */ } },
  // Amazon Partenaires : tag de suivi, ex. 'ourlet-21'.
  amazon: { tag: '' },
  // AliExpress Portals : lien suivi généré par leur API (champ promotion_link), rien à configurer ici.
};

const domaine = url => { try { return new URL(url).hostname.replace(/^www\./, ''); } catch { return ''; } };

/**
 * Renvoie { href, affilie } pour un produit.
 * href vaut null quand le produit est fictif (catalogue de démo).
 */
export function lienSortant(produit) {
  if (!produit.url) return { href: null, affilie: false };
  if (produit.lienAffilie) return { href: produit.lienAffilie, affilie: true }; // déjà suivi par la source
  const d = domaine(produit.url);

  const mid = CONFIG.awin.programmes[d];
  if (CONFIG.awin.affid && mid) {
    const href = `https://www.awin1.com/cread.php?awinmid=${encodeURIComponent(mid)}&awinaffid=${encodeURIComponent(CONFIG.awin.affid)}&ued=${encodeURIComponent(produit.url)}`;
    return { href, affilie: true };
  }
  if (CONFIG.amazon.tag && /(^|\.)amazon\.fr$/.test(d)) {
    const u = new URL(produit.url);
    u.searchParams.set('tag', CONFIG.amazon.tag);
    return { href: u.toString(), affilie: true };
  }
  return { href: produit.url, affilie: false };
}
