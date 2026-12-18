/**
 * Choisit le mode des données au build et refuse les configurations dangereuses :
 * - VITE_DATA_MODE=supabase sans adresse ou sans clé publique : build refusé ;
 * - valeur inconnue (faute de frappe) : build refusé ;
 * - branche de production sur Cloudflare Pages sans VITE_DATA_MODE explicite :
 *   build refusé (sinon un oubli de variables publierait une démo de 17 Mo).
 * Sans VITE_DATA_MODE ailleurs : démo sans adresse Supabase, Supabase sinon.
 */
export function choisirModeDonnees(env: Record<string, string | undefined>, commande: 'build' | 'serve'): 'demo' | 'supabase' {
  const voulu = env.VITE_DATA_MODE?.trim() || ''
  if (voulu !== '' && voulu !== 'demo' && voulu !== 'supabase') {
    throw new Error(`VITE_DATA_MODE="${voulu}" inconnu : mettre « demo » ou « supabase ».`)
  }
  const brancheProduction = env.BASMARKET_BRANCHE_PRODUCTION || 'main'
  if (commande === 'build' && env.CF_PAGES === '1' && env.CF_PAGES_BRANCH === brancheProduction && voulu === '') {
    throw new Error(`Branche de production (${brancheProduction}) : VITE_DATA_MODE doit être donné explicitement dans Cloudflare Pages.`)
  }
  const mode = voulu !== '' ? voulu : env.VITE_SUPABASE_URL ? 'supabase' : 'demo'
  if (mode === 'supabase' && (!env.VITE_SUPABASE_URL || !env.VITE_SUPABASE_ANON_KEY)) {
    throw new Error('Le mode supabase demande VITE_SUPABASE_URL et VITE_SUPABASE_ANON_KEY (clé publique « anon »).')
  }
  return mode
}
