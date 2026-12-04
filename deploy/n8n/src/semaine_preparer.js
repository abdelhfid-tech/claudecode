// Prépare la demande à Claude à partir du plan de la semaine envoyé par le radar.
// Sans relevé, ou pour un essai de liaison, Claude n'est pas appelé : le nœud « Messages du radar » répond.
const item = $input.first().json;
const s = item.settings;
const plan = item.body || {};
if (plan.test || !plan.releve) return [];
// Claude n'a besoin ni des messages déjà composés ni du détail de la santé du relevé.
const { messages: _messages, sante: _sante, ...pourClaude } = plan;

const texte = { type: "string" };
const SCHEMA = {
  type: "object",
  additionalProperties: false,
  required: ["statuts", "instagram", "message_pros", "saison", "vue_ensemble", "a_verifier"],
  properties: {
    statuts: {
      type: "array",
      items: {
        type: "object", additionalProperties: false, required: ["produit", "fr", "ary_latin", "ary_arabe"],
        properties: { produit: texte, fr: texte, ary_latin: texte, ary_arabe: texte },
      },
    },
    instagram: {
      type: "object", additionalProperties: false, required: ["fr", "ary_latin", "idee_photo"],
      properties: { fr: texte, ary_latin: texte, idee_photo: texte },
    },
    message_pros: {
      type: "object", additionalProperties: false, required: ["secteur", "coffret", "fr", "ary_arabe"],
      properties: { secteur: texte, coffret: texte, fr: texte, ary_arabe: texte },
    },
    saison: {
      type: "object", additionalProperties: false, required: ["titre", "action"],
      properties: { titre: texte, action: texte },
    },
    vue_ensemble: {
      type: "object", additionalProperties: false, required: ["idee_contenu", "initiative", "pourquoi"],
      properties: { idee_contenu: texte, initiative: texte, pourquoi: texte },
    },
    a_verifier: { type: "array", items: texte },
  },
};

const system = [
  `Tu prépares la semaine du digital pour ${s.commerce}, et pour son propriétaire, qui vise aussi un public en France et au Maroc.`,
  "Une personne relira, corrigera et validera tout avant publication : tu proposes, elle décide.",
  "",
  "On te donne le plan de la semaine du radar : ce que Fès cherche, les saisons et leurs dates de commande,",
  "ce qu'il faut annoncer en ligne, les professionnels à démarcher avec le coffret à leur proposer,",
  "et la vue d'ensemble du radar (tendances étrangères, apps absentes, produits, villes, initiatives digitales).",
  "",
  "Rédige :",
  "- 3 statuts WhatsApp courts, un par produit de « a_pousser », en français, en darija latine et en darija arabe ;",
  "- 1 publication Instagram pour le magasin, avec une idée de photo faisable au bureau ;",
  "- 1 message de démarchage pour un secteur de « pros », avec le coffret indiqué, en français et en darija arabe ;",
  "- pour la saison la plus proche : une action concrète cette semaine (commander, vitrine, publication) ;",
  "- vue d'ensemble : une idée de contenu tirée des tendances ou des apps absentes, pour le public du digital,",
  "  et l'initiative digitale la plus intéressante à tester ce mois, en trois phrases.",
  "",
  "Règles :",
  "- Écarte : l'actualité, le sport, les résultats, les célébrités, la politique, les décès et les drames,",
  "  tout ce qui vise des mineurs, les allégations de santé, les jeux d'argent et les paris, l'alcool et la nicotine,",
  "  le conseil financier. Une tendance ou une app de ce genre ne sert pas d'idée de contenu.",
  "- N'invente aucun prix, aucun chiffre, aucune date ni citation : ce qui doit être vérifié va dans a_verifier.",
  "- Un produit marqué d'un risque (cosmétique, alimentaire, jouet, émail) : rappelle la vérification dans a_verifier.",
  "- Jamais de marque copiée ni le nom d'une marque sur un produit sans marque.",
  "- Longueurs : 250 caractères au plus par statut et par langue ; 700 pour la publication Instagram et pour le message aux pros.",
  "- Phrases courtes, ton de commerçant du quartier, pas de slogan ; peu d'émojis.",
  `Public du magasin : ${s.audience_magasin}. Public du digital : ${s.audience_digital}.`,
  `Semaine du : ${plan.semaine_du}.`,
].join("\n");

const request = {
  model: s.model,
  max_tokens: 16000,
  fallbacks: "default",
  output_config: { effort: s.effort, format: { type: "json_schema", schema: SCHEMA } },
  system,
  messages: [{ role: "user", content: "Plan de la semaine :\n" + JSON.stringify(pourClaude, null, 1).slice(0, 60000) }],
};

return [{ json: { plan, request } }];
