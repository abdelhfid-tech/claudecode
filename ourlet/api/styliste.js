// POST /api/styliste : { messages: [{ role, content }], prefs } → réponse structurée de la styliste.
// Nécessite ANTHROPIC_API_KEY dans les variables d'environnement. Rien n'est journalisé ni conservé.

import Anthropic from '@anthropic-ai/sdk';
import { SCHEMA, consigne } from '../js/styliste.js';

const client = process.env.ANTHROPIC_API_KEY ? new Anthropic() : null;

async function lireCorps(req) {
  if (req.body && typeof req.body === 'object') return req.body; // déjà lu par Vercel
  let brut = '';
  for await (const morceau of req) { brut += morceau; if (brut.length > 20000) throw new Error('trop long'); }
  return JSON.parse(brut || '{}');
}

const repondre = (res, code, donnees) => {
  res.statusCode = code;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.end(JSON.stringify(donnees));
};

export default async function handler(req, res) {
  if (req.method !== 'POST') return repondre(res, 405, { erreur: 'POST uniquement' });
  if (!client) return repondre(res, 503, { erreur: 'styliste non configurée (clé manquante)' });

  let corps;
  try { corps = await lireCorps(req); } catch { return repondre(res, 400, { erreur: 'requête illisible' }); }
  const messages = (Array.isArray(corps.messages) ? corps.messages : [])
    .filter(m => (m.role === 'user' || m.role === 'assistant') && typeof m.content === 'string')
    .slice(-10)
    .map(m => ({ role: m.role, content: m.content.slice(0, 1000) }));
  if (!messages.length || messages[0].role !== 'user' || messages.at(-1).role !== 'user')
    return repondre(res, 400, { erreur: 'conversation invalide' });
  const p = corps.prefs ?? {};
  const prefs = { profil: String(p.profil ?? 'sobre'), couverture: String(p.couverture ?? 'couvrant'), zones: Array.isArray(p.zones) ? p.zones.map(String).slice(0, 8) : [], budget: Number(p.budget) || 120, occasion: String(p.occasion ?? 'quotidien'),
    etatProduit: ['tous', 'neuf', 'occasion'].includes(p.etatProduit) ? p.etatProduit : 'tous', livraison: { delaiMax: Math.min(30, Math.max(0, Number(p.delaiMax) || 0)) } };

  try {
    const reponse = await client.beta.messages.create({
      model: 'claude-opus-5-5',
      max_tokens: 4000,
      betas: ['server-side-fallback-2026-07-01'],
      fallbacks: 'default',
      output_config: { effort: 'low', format: { type: 'json_schema', schema: SCHEMA } },
      system: consigne(prefs),
      messages,
    });
    if (reponse.stop_reason === 'refusal') return repondre(res, 200, horsSujet());
    const texte = reponse.content.find(b => b.type === 'text')?.text;
    return repondre(res, 200, JSON.parse(texte));
  } catch (e) {
    if (e instanceof Anthropic.RateLimitError) return repondre(res, 429, { erreur: 'trop de demandes, réessaie dans un instant' });
    if (e instanceof Anthropic.APIError) return repondre(res, 502, { erreur: `service indisponible (${e.status})` });
    return repondre(res, 500, { erreur: 'erreur inattendue' });
  }
}

const horsSujet = () => ({
  reponse: 'Je ne peux pas t\'aider là-dessus, mais je peux te composer une tenue : dis-moi l\'occasion et ton budget.',
  hors_sujet: true,
  ouvrir: '',
  reglages: { profil: '', couverture: '', budget: 0, occasion: '', couleurs_souhaitees: [], couleurs_evitees: [] },
  recherche: { categorie: '', texte: '' },
});
