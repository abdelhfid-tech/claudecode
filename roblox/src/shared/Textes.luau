--!strict
-- Les textes de l'essai, en français et en anglais (l'arabe viendra après l'essai de rendu
-- et une relecture par un arabophone).
-- Module pur, testable hors de Studio (tests/textes.luau).
--
-- Règles : aucune citation sourcée, aucune parole prêtée à un Compagnon. Ce ne sont que des
-- légendes de récit, des répliques de chimères et des mots d'interface. Les répliques du chapitre,
-- reprises mot pour mot du jeu web, sont à part, dans Recit.luau, avec leurs propres règles. Une légende tient en
-- 90 signes au plus. Les clés bouton_, nom_ et statut_ sont des mots d'interface (4 mots au
-- plus) ; tout le reste compte dans le budget de lecture de l'essai.

local Textes = {}

Textes.LANGUES = { "fr", "en" }
Textes.MAX_SIGNES_LEGENDE = 90

local TABLES: { [string]: { [string]: string } } = {
	fr = {
		legende_lieu = "Désert de Samâwa, an 13 de l’Hégire.",
		legende_marche = "La colonne marche de nuit. Avance vers la lumière.",
		legende_murmure = "Quelque chose murmure dans le vent.",
		legende_mirage = "Plus loin, une eau brille. Elle recule quand on avance.",
		devoile = "DÉVOILÉ",
		legende_defait = "Le mirage se défait. La colonne reprend sa marche.",
		legende_fuite = "La colonne recule. Les chimères attendent.",
		fin_essai = "Fin de l’essai. Merci d’avoir marché avec la colonne.",
		rejouer = "Recommencer",
		inviter = "Inviter un compagnon de route",
		caravane_preparation = "Préparation de ta caravane…",
		caravane_complete = "Cette caravane est complète (4 places). Une nouvelle caravane part pour toi.",
		caravane_echec = "La caravane n’a pas pu partir. Nouvel essai…",
		caravane_abandon = "La caravane n’a pas pu partir. Reviens dans un moment.",
		invitation_studio = "Les invitations ne marchent pas dans Studio : teste-les sur la place publiée.",
		nom_murmure = "Murmure de soif",
		bouton_courir = "Courir",
		aide_courir = "Maintiens Maj pour courir.",
		-- Combat : répliques des chimères, reprises du jeu web (ce sont des chimères, pas des
		-- personnes ; elles s'affichent en italique, sans guillemets).
		replique_murmure = "Combien de gorgées reste-t-il ?",
		replique_mirage = "Viens. Encore dix pas.",
		aide_combat = "Trouve sa faille : Frapper ou Vertus.",
		aide_elan = "Élan : dépense ta Niyya pour frapper plusieurs fois.",
		aide_cible = "Touche une chimère pour la viser.",
		bouton_fer = "Frapper",
		bouton_vertu = "Vertus",
		bouton_fuite = "Fuite",
		bouton_musique = "Musique",
		bouton_shajaa = "Courage",
		bouton_sabr = "Patience",
		bouton_ilm = "Savoir",
		bouton_garde = "Garde",
		bouton_elan = "Élan",
		nom_mirage = "Le Mirage",
		nom_gorge = "Gorge sèche",
		nom_eau = "Eau trompeuse",
		nom_loin = "Toujours plus loin",
		nom_niyya = "Niyya",
		nom_constance = "Constance",
		statut_a_toi = "À toi",
		statut_compagnon = "Un compagnon choisit",
		statut_faille = "Faille !",
		statut_voile = "Voile ôté",
		statut_revoile = "Se revoile",
		statut_assis = "S’assied",
		statut_releve = "Se relève",
		statut_garde = "En garde",
		statut_retarde = "Retardé",
		statut_fuite = "Se retire",
		-- Le camp et le récit (les répliques elles-mêmes sont dans Recit.luau)
		aide_parler = "Approche-toi des hommes du camp pour leur parler.",
		fin_suite = "À suivre : la crête du cinquième jour, et la Soif.",
		avis_codex = "Nouveau feuillet du codex",
		bouton_parler = "Parler",
		bouton_codex = "Codex",
		bouton_conge = "Prendre congé",
		bouton_fermer = "Fermer",
		bouton_suite = "Suite",
		nom_a = "à",
		nom_recit = "Récit",
		nom_objectif = "Objectif",
	},
	en = {
		legende_lieu = "The Samawa desert, year 13 of the Hijra.",
		legende_marche = "The column marches by night. Walk toward the light.",
		legende_murmure = "Something is whispering in the wind.",
		legende_mirage = "Further on, water shimmers. It draws back as you walk.",
		devoile = "UNVEILED",
		legende_defait = "The mirage comes apart. The column marches on.",
		legende_fuite = "The column falls back. The chimeras wait.",
		fin_essai = "End of the test. Thank you for walking with the column.",
		rejouer = "Start again",
		inviter = "Invite a fellow traveller",
		caravane_preparation = "Preparing your caravan…",
		caravane_complete = "This caravan is full (4 seats). A new caravan is leaving for you.",
		caravane_echec = "The caravan could not leave. Trying again…",
		caravane_abandon = "The caravan could not leave. Please come back in a moment.",
		invitation_studio = "Invites do not work in Studio: test them on the published place.",
		nom_murmure = "Whisper of thirst",
		bouton_courir = "Run",
		aide_courir = "Hold Shift to run.",
		replique_murmure = "How many sips are left?",
		replique_mirage = "Come. Ten more steps.",
		aide_combat = "Find its weak spot: Strike or Virtues.",
		aide_elan = "Surge: spend your Niyya to strike several times.",
		aide_cible = "Tap a chimera to aim at it.",
		bouton_fer = "Strike",
		bouton_vertu = "Virtues",
		bouton_fuite = "Flee",
		bouton_musique = "Music",
		bouton_shajaa = "Courage",
		bouton_sabr = "Patience",
		bouton_ilm = "Knowledge",
		bouton_garde = "Guard",
		bouton_elan = "Surge",
		nom_mirage = "The Mirage",
		nom_gorge = "Dry throat",
		nom_eau = "False water",
		nom_loin = "Ever further",
		nom_niyya = "Niyya",
		nom_constance = "Resolve",
		statut_a_toi = "Your turn",
		statut_compagnon = "A companion is choosing",
		statut_faille = "Weak spot!",
		statut_voile = "Veil removed",
		statut_revoile = "Veils again",
		statut_assis = "Sits down",
		statut_releve = "Gets up",
		statut_garde = "On guard",
		statut_retarde = "Delayed",
		statut_fuite = "Withdraws",
		aide_parler = "Walk up to the men of the camp to talk to them.",
		fin_suite = "To be continued: the ridge of the fifth day, and the Thirst.",
		avis_codex = "New codex page",
		bouton_parler = "Talk",
		bouton_codex = "Codex",
		bouton_conge = "Take your leave",
		bouton_fermer = "Close",
		bouton_suite = "Next",
		nom_a = "to",
		nom_recit = "Story",
		nom_objectif = "Objective",
	},
}

-- La langue du joueur d'après sa langue Roblox : le français pour « fr-… », l'anglais sinon.
function Textes.langue(localeId: string?): string
	if type(localeId) == "string" and string.sub(string.lower(localeId), 1, 2) == "fr" then
		return "fr"
	end
	return "en"
end

-- Un texte ; à défaut, le français ; à défaut, la clé elle-même (pour voir l'oubli à l'écran).
function Textes.get(langue: string, cle: string): string
	local tableLangue = TABLES[langue] or TABLES.en
	return tableLangue[cle] or TABLES.fr[cle] or cle
end

-- Toutes les clés d'une langue, triées.
function Textes.cles(langue: string): { string }
	local liste = {}
	for cle in TABLES[langue] or {} do
		table.insert(liste, cle)
	end
	table.sort(liste)
	return liste
end

-- Les clés présentes dans une langue et absentes d'une autre, sous la forme « en:cle ».
function Textes.manquantes(): { string }
	local manque = {}
	for _, langueA in Textes.LANGUES do
		for cle in TABLES[langueA] do
			for _, langueB in Textes.LANGUES do
				if TABLES[langueB][cle] == nil then
					table.insert(manque, langueB .. ":" .. cle)
				end
			end
		end
	end
	table.sort(manque)
	return manque
end

-- Vrai pour un mot d'interface (bouton, nom, statut), qui ne compte pas dans le budget de lecture.
function Textes.estInterface(cle: string): boolean
	for _, prefixe in { "bouton_", "nom_", "statut_" } do
		if string.sub(cle, 1, #prefixe) == prefixe then
			return true
		end
	end
	return false
end

-- Nombre de mots d'un texte, pour tenir le budget de 500 à 600 mots de l'épisode.
function Textes.mots(texte: string): number
	local n = 0
	for _ in string.gmatch(texte, "%S+") do
		n += 1
	end
	return n
end

return Textes
