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
		legende_lieu = "Désert de Samâwa · an 13 de l’Hégire",
		legende_marche = "Avance vers la lumière !",
		legende_murmure = "Des chimères surgissent du sable !",
		legende_mirage = "Le Mirage apparaît !",
		devoile = "DÉVOILÉ",
		legende_defait = "Le Mirage est dissipé !",
		legende_fuite = "Repli ! Les chimères t’attendent.",
		fin_essai = "Chapitre terminé !",
		rejouer = "Rejouer",
		inviter = "Inviter un ami",
		caravane_preparation = "Ta caravane se prépare…",
		caravane_complete = "Caravane pleine (4/4). On t’en ouvre une autre !",
		caravane_echec = "Départ raté. On réessaie…",
		caravane_abandon = "Départ impossible. Réessaie dans un moment.",
		invitation_studio = "Les invitations ne marchent pas dans Studio. Teste sur la place publiée.",
		nom_murmure = "Murmure de soif",
		bouton_courir = "Courir",
		aide_courir = "Maj : courir",
		-- Combat : répliques des chimères, reprises du jeu web (ce sont des chimères, pas des
		-- personnes ; elles s'affichent en italique, sans guillemets).
		replique_murmure = "Combien de gorgées reste-t-il ?",
		replique_mirage = "Viens. Encore dix pas.",
		aide_combat = "Trouve sa faille : Frapper ou Vertus !",
		aide_elan = "Élan : frappe plusieurs fois avec ta Niyya",
		aide_cible = "Touche une chimère pour la cibler",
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
		statut_a_toi = "À toi !",
		statut_compagnon = "Un allié choisit…",
		statut_faille = "Faille !",
		statut_voile = "Voile ôté",
		statut_revoile = "Se revoile",
		statut_assis = "S’assied",
		statut_releve = "Se relève",
		statut_garde = "En garde",
		statut_retarde = "Retardé",
		statut_fuite = "Se retire",
		-- Le camp et le récit (les répliques elles-mêmes sont dans Recit.luau)
		aide_parler = "Approche-toi des gens du camp pour leur parler",
		fin_suite = "Prochain chapitre : la Soif",
		avis_codex = "Nouvelle page du codex !",
		bouton_parler = "Parler",
		bouton_codex = "Codex",
		bouton_conge = "Au revoir",
		bouton_fermer = "Fermer",
		bouton_suite = "Suite",
		nom_a = "à",
		nom_recit = "Récit",
		nom_objectif = "Quête",
	},
	en = {
		legende_lieu = "Samawa desert · year 13 AH",
		legende_marche = "Walk toward the light!",
		legende_murmure = "Chimeras rise from the sand!",
		legende_mirage = "The Mirage appears!",
		devoile = "UNVEILED",
		legende_defait = "The Mirage is gone!",
		legende_fuite = "Fall back! The chimeras are waiting.",
		fin_essai = "Chapter complete!",
		rejouer = "Play again",
		inviter = "Invite a friend",
		caravane_preparation = "Getting your caravan ready…",
		caravane_complete = "Caravan full (4/4). Opening a new one for you!",
		caravane_echec = "Couldn’t leave. Trying again…",
		caravane_abandon = "Couldn’t leave. Try again in a moment.",
		invitation_studio = "Invites don’t work in Studio. Test on the published place.",
		nom_murmure = "Whisper of thirst",
		bouton_courir = "Run",
		aide_courir = "Shift: run",
		replique_murmure = "How many sips are left?",
		replique_mirage = "Come. Ten more steps.",
		aide_combat = "Find its weak spot: Strike or Virtues!",
		aide_elan = "Surge: strike several times with your Niyya",
		aide_cible = "Tap a chimera to target it",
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
		statut_a_toi = "Your turn!",
		statut_compagnon = "An ally is choosing…",
		statut_faille = "Weak spot!",
		statut_voile = "Veil removed",
		statut_revoile = "Veils again",
		statut_assis = "Sits down",
		statut_releve = "Gets up",
		statut_garde = "On guard",
		statut_retarde = "Delayed",
		statut_fuite = "Withdraws",
		aide_parler = "Walk up to people in the camp to talk",
		fin_suite = "Next chapter: the Thirst",
		avis_codex = "New codex page!",
		bouton_parler = "Talk",
		bouton_codex = "Codex",
		bouton_conge = "Goodbye",
		bouton_fermer = "Close",
		bouton_suite = "Next",
		nom_a = "to",
		nom_recit = "Story",
		nom_objectif = "Quest",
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
