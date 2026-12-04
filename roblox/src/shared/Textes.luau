--!strict
-- Les textes de l'essai, en français et en anglais (l'arabe viendra après l'essai de rendu
-- et une relecture par un arabophone).
-- Module pur, testable hors de Studio (tests/textes.luau).
--
-- Règles : aucune citation sourcée, aucune parole prêtée à un Compagnon. Ce ne sont que des
-- légendes de récit et des mots d'interface. Une légende tient en 90 signes au plus.

local Textes = {}

Textes.LANGUES = { "fr", "en" }
Textes.MAX_SIGNES_LEGENDE = 90

local TABLES: { [string]: { [string]: string } } = {
	fr = {
		legende_lieu = "Désert de Samâwa, an 13 de l’Hégire.",
		legende_marche = "La colonne marche de nuit. Avance vers la lumière.",
		legende_murmure = "Quelque chose murmure dans le vent.",
		bouton_eclairer = "Éclairer",
		devoile = "DÉVOILÉ",
		legende_defait = "Le murmure se défait. La colonne reprend sa marche.",
		fin_essai = "Fin de l’essai. Merci d’avoir marché avec la colonne.",
		rejouer = "Recommencer",
		inviter = "Inviter un compagnon de route",
		caravane_preparation = "Préparation de ta caravane…",
		caravane_complete = "Cette caravane est complète (4 places). Une nouvelle caravane part pour toi.",
		caravane_echec = "La caravane n’a pas pu partir. Nouvel essai…",
		caravane_abandon = "La caravane n’a pas pu partir. Reviens dans un moment.",
		invitation_studio = "Les invitations ne marchent pas dans Studio : teste-les sur la place publiée.",
		nom_murmure = "Murmure de soif",
		trop_loin = "Approche-toi du murmure.",
		bouton_courir = "Courir",
		bouton_marcher = "Marcher",
		aide_courir = "Maintiens Maj pour courir.",
	},
	en = {
		legende_lieu = "The Samawa desert, year 13 of the Hijra.",
		legende_marche = "The column marches by night. Walk toward the light.",
		legende_murmure = "Something is whispering in the wind.",
		bouton_eclairer = "Shed light",
		devoile = "UNVEILED",
		legende_defait = "The whisper comes apart. The column marches on.",
		fin_essai = "End of the test. Thank you for walking with the column.",
		rejouer = "Start again",
		inviter = "Invite a fellow traveller",
		caravane_preparation = "Preparing your caravan…",
		caravane_complete = "This caravan is full (4 seats). A new caravan is leaving for you.",
		caravane_echec = "The caravan could not leave. Trying again…",
		caravane_abandon = "The caravan could not leave. Please come back in a moment.",
		invitation_studio = "Invites do not work in Studio: test them on the published place.",
		nom_murmure = "Whisper of thirst",
		trop_loin = "Get closer to the whisper.",
		bouton_courir = "Run",
		bouton_marcher = "Walk",
		aide_courir = "Hold Shift to run.",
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

-- Nombre de mots d'un texte, pour tenir le budget de 500 à 600 mots de l'épisode.
function Textes.mots(texte: string): number
	local n = 0
	for _ in string.gmatch(texte, "%S+") do
		n += 1
	end
	return n
end

return Textes
