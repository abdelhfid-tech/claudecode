--!strict
-- Les réglages de l'essai, réunis ici pour les ajuster sans fouiller le reste du code.
-- Toutes les distances sont en studs, toutes les durées en secondes.

local Config = {
	-- Caravane fermée
	ESSAIS_TELEPORTATION = 3, -- nouvelles tentatives avant d'abandonner un départ
	PAUSE_CARAVANE_COMPLETE = 3, -- le temps de lire « caravane complète » avant d'en créer une autre

	-- Avatars : chaque joueur garde son avatar Roblox (décision de l'auteur, 4 décembre 2026).
	-- Passe à true pour revenir à la robe simple de la colonne (voir src/server/Tenue.luau).
	ROBE_DE_LA_COLONNE = false,

	-- Rencontre
	RAYON_RENCONTRE = 26, -- à cette distance du point de rencontre, les murmures surgissent
	PORTEE_ECLAIRER = 45, -- distance maximale entre le témoin et sa chimère
	DELAI_ECLAIRER = 0.4, -- entre deux gestes d'un même témoin
	PAS_MINIMUM = 8, -- distance parcourue pour compter le « premier pas »

	-- Rythme
	PAUSE_AVANT_DEFAIT = 1.5,
	PAUSE_AVANT_FIN = 5,
	DELAI_REAPPARITION = 2,

	-- Légendes
	VITESSE_ECRITURE = 0.035, -- par signe
	DUREE_LEGENDE = 3.5, -- temps de lecture une fois la phrase écrite

	-- Essais réservés à Studio (rendu de l'arabe)
	ESSAIS_ARABE_DANS_STUDIO = true,

	-- Entonnoir d'accueil (Creator Dashboard, Analytics, Onboarding)
	ETAPES = { "Arrivee", "PremierPas", "Rencontre", "PremierDevoile", "FinEssai" },
}

return Config
