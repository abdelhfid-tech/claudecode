// Compteur des clics de sortie, pour le tableau de bord. Base : Supabase (projet « ourlet », Paris).
// - écriture : fonction ourlet_compter_clic, appelée avec la clé publique (SUPABASE_PUBLISHABLE_KEY) ;
// - lecture : fonction ourlet_statistiques_clics, réservée à la clé secrète (SUPABASE_SECRET_KEY).
// La table n'est lisible ni modifiable directement par personne d'autre. Rien sur la personne :
// date, site, origine, produit, lien affilié ou non.
// Sans Supabase configuré (en local, dans les tests), un compteur en mémoire prend le relais.

const url = () => process.env.SUPABASE_URL?.replace(/\/$/, '');
export const persistant = () => Boolean(url() && process.env.SUPABASE_PUBLISHABLE_KEY);

async function rpc(fonction, corps, cle, { signal } = {}) {
  const r = await fetch(`${url()}/rest/v1/rpc/${fonction}`, {
    method: 'POST', signal,
    headers: { apikey: cle, 'Content-Type': 'application/json' },
    body: JSON.stringify(corps),
  });
  if (!r.ok) throw new Error(`Supabase HTTP ${r.status}`);
  const texte = await r.text();
  return texte ? JSON.parse(texte) : null;
}

// ——— Repli en mémoire ———
const memoire = [];
export const viderMemoire = () => { memoire.length = 0; };

/** Enregistre un clic. Ne jette jamais : un compteur en panne ne doit pas bloquer la sortie. */
export async function compterClic({ domaine, origine, produit, nom, affilie }, { signal } = {}) {
  const ligne = { p_domaine: domaine, p_origine: origine, p_produit: produit || null, p_nom: nom || null, p_affilie: Boolean(affilie) };
  try {
    if (persistant()) await rpc('ourlet_compter_clic', ligne, process.env.SUPABASE_PUBLISHABLE_KEY, { signal });
    else memoire.push({ ...ligne, le: new Date() });
    return true;
  } catch (e) {
    console.log(JSON.stringify({ evenement: 'compteur_en_panne', raison: e.message }));
    return false;
  }
}

/** Statistiques des `jours` derniers jours : par jour, par boutique, par origine, produits les plus cliqués. */
export async function statistiques(jours = 30) {
  const n = Math.min(Math.max(Number(jours) || 30, 1), 365);
  if (persistant()) {
    if (!process.env.SUPABASE_SECRET_KEY) throw new Error('SUPABASE_SECRET_KEY manquante');
    return { persistant: true, ...(await rpc('ourlet_statistiques_clics', { p_jours: n }, process.env.SUPABASE_SECRET_KEY)) };
  }
  const debut = new Date(); debut.setUTCHours(0, 0, 0, 0); debut.setUTCDate(debut.getUTCDate() - (n - 1));
  const periode = memoire.filter(c => c.le >= debut);
  const jourDe = d => d.toISOString().slice(0, 10);
  const parJour = Array.from({ length: n }, (_, i) => {
    const jour = jourDe(new Date(debut.getTime() + i * 86400000));
    return { jour, clics: periode.filter(c => jourDe(c.le) === jour).length };
  });
  const grouper = cle => periode.reduce((m, c) => m.set(cle(c), [...(m.get(cle(c)) ?? []), c]), new Map());
  const boutiques = [...grouper(c => c.p_domaine)].map(([domaine, l]) => ({ domaine, clics: l.length, affilies: l.filter(c => c.p_affilie).length })).sort((a, b) => b.clics - a.clics);
  const origines = Object.fromEntries([...grouper(c => c.p_origine)].map(([o, l]) => [o, l.length]));
  const produits = [...grouper(c => `${c.p_produit}|${c.p_domaine}`)].filter(([k]) => !k.startsWith('null|'))
    .map(([, l]) => ({ produit: l[0].p_produit, domaine: l[0].p_domaine, nom: l.at(-1).p_nom, clics: l.length }))
    .sort((a, b) => b.clics - a.clics).slice(0, 15);
  return { persistant: false, jours: n, total: periode.length, parJour, boutiques, origines, produits };
}
