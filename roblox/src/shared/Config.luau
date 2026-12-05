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

	-- Déplacements (Maj, bouton Courir sur téléphone, clic du stick gauche à la manette)
	VITESSE_MARCHE = 16, -- la vitesse par défaut de Roblox
	VITESSE_COURSE = 26,
	CHAMP_DE_VISION = 70, -- celui de Roblox par défaut
	CHAMP_EN_COURSE = 78, -- la vue s'élargit un peu quand on court
	-- La caméra : Roblox la pose à 12,5 studs, trop près pour voir le camp et la colonne. On la
	-- recule à l'apparition ; la molette, le pincement ou I/O la règlent entre le min et le max.
	RECUL_CAMERA = 22,
	RECUL_MIN = 8,
	RECUL_MAX = 48,
	SEUIL_POUSSIERE = 20, -- au-delà de cette vitesse, le sable vole sous les pieds

	-- Le camp et le départ (le récit : src/shared/Recit.luau)
	-- Au départ, on attend que chacun ait lu la scène et la citation ; au plus ce temps-là.
	ATTENTE_DEPART = 120,
	VITESSE_DIALOGUE = 0.016, -- par signe, dans la fenêtre de dialogue
	DUREE_CARTE = 4.2, -- la carte du chapitre, si l'on ne touche rien
	RAPPEL_OBJECTIF = 6, -- au plus un rappel de la quête toutes les 6 secondes

	-- Rencontre
	RAYON_RENCONTRE = 26, -- à cette distance du point de rencontre, les murmures surgissent
	PAS_MINIMUM = 8, -- distance parcourue pour compter le « premier pas »

	-- Combat au tour par tour (les règles sont dans Combat.luau)
	-- À plusieurs, un témoin qui ne choisit pas se met en Garde au bout de ce temps, pour ne pas
	-- bloquer les autres. Seul, on attend autant qu'il faut : pas de minuteur.
	ATTENTE_MAX = 30,
	PAUSE_VAGUE = 2.5, -- entre les murmures et le Mirage, le temps de lire la légende
	-- Le temps de jouer chaque événement à l'écran ; le serveur attend la somme avant la suite.
	DUREES = {
		tour = 0.3,
		frappe = 0.5,
		coup = 0.55,
		devoile = 1.1, -- en plus du coup qui dévoile
		garde = 0.7,
		competence = 1.1,
		recul = 0.4,
		assis = 1,
		releve = 1,
		revoile = 1,
		dissipee = 0.6,
		attend = 0.8,
		fuite = 0.9, -- le témoin qui fuit court se mettre à l'abri
	} :: { [string]: number },
	-- Celui qui fuit se retrouve à cette distance derrière sa place, hors du rayon de la rencontre :
	-- il faut revenir vers la lumière pour que les chimères surgissent de nouveau.
	RECUL_FUITE = 30,

	-- Le son (src/client/Sons.luau) : le vent et le duff, et de petits effets. Les fichiers sont
	-- dans sons/ ; une fois importés dans Roblox, leurs identifiants vont ici. 0 : ce son reste muet.
	VOLUME_MUSIQUE = 0.45,
	VOLUME_EFFETS = 0.7,
	SONS = {
		vent = 0, -- boucle
		duff_marche = 0, -- boucle
		duff_combat = 0, -- boucle
		surgir = 0,
		course = 0,
		taille = 0,
		lumiere = 0,
		rayon = 0,
		touche = 0,
		faille = 0,
		devoile = 0,
		garde = 0,
		attaque = 0,
		dissipe = 0,
		fuite = 0,
		atoi = 0,
		clic = 0,
		duff = 0, -- trois coups de duff : la carte du chapitre, la fin du conseil
		page = 0, -- une page qu'on tourne : le codex
	} :: { [string]: number },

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
