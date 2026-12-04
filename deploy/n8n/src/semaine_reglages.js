// Réglages du flux « Radar : plan de la semaine ». Modifiez seulement cet objet.
const REGLAGES = {
  // Votre identifiant de discussion Telegram (le même que pour le flux du contenu réactif).
  telegram_chat_id: "",

  // Modèle Claude et niveau d'effort. Un appel par semaine : quelques centimes (estimation).
  model: "claude-opus-5-5",
  effort: "medium",

  // Votre commerce, en une phrase (rayons, lieu de passage…). Écrivez-la ici après l'import :
  // elle reste dans votre n8n, jamais dans le dépôt public.
  commerce: "un commerce de Fès",
  audience_magasin: "familles et voisins de Fès, en darija et en français",
  audience_digital: "entrepreneurs et curieux du numérique en France et au Maroc, et la diaspora",
};

return $input.all().map((item) => ({ json: { ...item.json, settings: REGLAGES } }));
