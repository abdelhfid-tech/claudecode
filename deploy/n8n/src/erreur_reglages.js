// Réglages du flux « Radar : alerte d'erreur ». Modifiez seulement cet objet.
// Ce flux prévient sur Telegram quand un autre flux du radar échoue : choisissez-le comme
// « Error workflow » dans les réglages (Settings) des flux « contenu réactif » et « plan de la semaine ».
const REGLAGES = {
  // Votre identifiant de discussion Telegram (le même que pour les autres flux).
  telegram_chat_id: "",
};

return $input.all().map((item) => ({ json: { ...item.json, settings: REGLAGES } }));
