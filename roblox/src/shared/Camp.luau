--!strict
-- Le plan du camp : où sont les tentes, les chameaux, les arbres, les pierres.
-- Données pures, sans API Roblox : le serveur les construit (src/server/Decor.luau), le client fait
-- passer la caravane de l'horizon (src/client/Horizon.luau), Lune vérifie que rien ne barre le chemin
-- vers la lumière (tests/test_camp.luau), et la démo web reprend les mêmes nombres.
--
-- Un camp de bédouins du VIIᵉ siècle, de nuit : tentes noires en poil de chèvre, rideaux et tapis
-- tissés à motifs (le tissage sadu), chameaux couchés avec selles, glands et outres, jarres d'eau,
-- acacias, pierres du désert de Samâwa. Rien d'anachronique : ni dôme, ni minaret, ni cafetière
-- (le café vient bien plus tard), ni lanterne ajourée. Aucune écriture arabe, aucun drapeau.
-- Personne dans le décor : la caravane de l'horizon n'a que des chameaux.

export type Point = { x: number, z: number }

local Camp = {}

Camp.APPARITION = { x = 0, z = 14 }
Camp.FEU = { x = 9, z = 8 }
Camp.LUMIERE = { x = 0, z = -88 }
Camp.RENCONTRE = { x = 0, z = -60 }

-- Les limites invisibles de l'essai (voir Monde.luau).
Camp.LIMITES = { xMin = -40, xMax = 40, zMin = -105, zMax = 40 }

-- Là où les murmures surgissent et où l'on va les éclairer : on n'y pose rien.
Camp.ZONE_RENCONTRE = { xMin = -30, xMax = 30, zMin = -90, zMax = -34 }

-- Tentes en poil de chèvre, 18 studs sur 9, ouvertes vers le feu. On peut y entrer.
Camp.TENTE = { largeur = 18, profondeur = 9, faite = 6.8, avant = 5.6, arriere = 4.2 }
Camp.TENTES = {
	{ x = -21, z = 10 },
	{ x = -10, z = 31 },
	{ x = 14, z = 32 },
	{ x = 31, z = 14 },
}

-- Tapis tissés autour du feu : angle vu depuis le feu (radians), distance au feu.
Camp.TAPIS_DU_FEU = {
	{ angle = -0.65, distance = 5.6, motif = 1 },
	{ angle = 0.3, distance = 5.6, motif = 2 },
	{ angle = 1.25, distance = 5.6, motif = 3 },
}

-- cap : la direction de la tête, en radians autour de la verticale. couche : agenouillé au repos.
Camp.CHAMEAUX = {
	{ x = -30, z = -6, cap = 1.9, couche = true, robe = 1 },
	{ x = -31, z = 24, cap = 2.9, couche = false, robe = 2 },
	{ x = 33, z = -6, cap = -1.4, couche = true, robe = 3 },
	{ x = 23, z = -17, cap = -0.5, couche = false, robe = 1 },
	{ x = -17, z = -15, cap = 0.7, couche = true, robe = 2 },
}

-- Réserves d'eau : jarres de terre et outres en peau.
Camp.JARRES = {
	{ x = -14, z = 23 },
	{ x = 4, z = 25 },
}

-- Acacias du désert : tronc tordu, feuillage plat. taille : 1 pour un arbre d'environ 8 studs.
Camp.ACACIAS = {
	{ x = -33, z = -36, taille = 1.0 },
	{ x = 35, z = -46, taille = 1.15 },
	{ x = -31, z = -94, taille = 0.9 },
	{ x = 34, z = -84, taille = 1.05 },
	{ x = 36, z = 35, taille = 0.85 },
}

-- Pierres et buissons secs, tirés une fois pour toutes loin du chemin (r : rayon en studs).
Camp.PIERRES = {
	{ x = -38.0, z = -13.6, r = 0.9, cap = 1.32 },
	{ x = 19.2, z = -29.5, r = 1.3, cap = 4.3 },
	{ x = 10.3, z = -23.6, r = 0.8, cap = 2.35 },
	{ x = 32.2, z = -35.9, r = 1.4, cap = 3.63 },
	{ x = 31.3, z = -14.8, r = 1.0, cap = 2.11 },
	{ x = 28.7, z = -96.4, r = 0.9, cap = 3.52 },
	{ x = 33.4, z = -63.9, r = 1.5, cap = 1.58 },
	{ x = -8.3, z = -25.7, r = 1.7, cap = 0.7 },
	{ x = 24.3, z = -94.5, r = 1.1, cap = 0.96 },
	{ x = 31.0, z = -28.9, r = 0.9, cap = 0.07 },
	{ x = -19.1, z = -94.7, r = 0.5, cap = 3.87 },
	{ x = -20.4, z = -30.8, r = 1.2, cap = 4.32 },
	{ x = -9.6, z = -16.1, r = 0.7, cap = 3.07 },
	{ x = 32.1, z = -100.0, r = 1.8, cap = 1.18 },
	{ x = 4.9, z = -97.0, r = 1.6, cap = 4.4 },
	{ x = -29.6, z = -13.8, r = 0.7, cap = 4.32 },
	{ x = -10.5, z = -29.9, r = 0.5, cap = 1.88 },
	{ x = -5.4, z = -94.8, r = 1.6, cap = 5.17 },
	{ x = -35.2, z = -88.9, r = 0.6, cap = 0.68 },
	{ x = -31.6, z = -101.1, r = 1.3, cap = 5.94 },
	{ x = 37.5, z = -61.4, r = 1.4, cap = 4.86 },
	{ x = -20.5, z = -24.5, r = 1.9, cap = 0.96 },
	{ x = 32.3, z = -53.2, r = 0.7, cap = 1.32 },
	{ x = -37.5, z = -62.3, r = 0.6, cap = 1.47 },
	{ x = 36.1, z = -67.7, r = 0.6, cap = 2.15 },
	{ x = 34.6, z = -26.4, r = 0.8, cap = 1.5 },
}

Camp.BUISSONS = {
	{ x = 4.8, z = 20.3, r = 1.0 },
	{ x = -23.7, z = -19.5, r = 1.0 },
	{ x = -36.8, z = 11.7, r = 1.3 },
	{ x = -34.6, z = -16.1, r = 1.0 },
	{ x = 9.1, z = -13.9, r = 1.5 },
	{ x = -28.5, z = 30.8, r = 1.7 },
	{ x = -32.0, z = -52.4, r = 1.1 },
	{ x = 22.6, z = -100.4, r = 1.7 },
	{ x = -35.5, z = -77.8, r = 1.5 },
	{ x = -16.3, z = -2.3, r = 1.1 },
	{ x = 29.7, z = -20.8, r = 1.7 },
	{ x = -35.8, z = 0.9, r = 1.3 },
	{ x = 8.7, z = -5.1, r = 1.4 },
	{ x = -31.5, z = -59.2, r = 1.4 },
	{ x = 10.3, z = -31.4, r = 1.3 },
	{ x = 9.7, z = -94.6, r = 1.1 },
	{ x = -35.8, z = 15.7, r = 0.9 },
	{ x = -19.8, z = -8.7, r = 1.0 },
	{ x = -24.2, z = -96.6, r = 1.7 },
	{ x = 25.5, z = -2.9, r = 1.5 },
	{ x = -37.3, z = -86.0, r = 1.4 },
	{ x = -7.2, z = 5.8, r = 1.4 },
}

-- Le reste de l'armée campe plus loin, derrière les limites : des tentes et quelques feux.
Camp.CAMPS_LOINTAINS = {
	tentes = {
		{ x = -52, z = 42, cap = 0.4 },
		{ x = 48, z = 52, cap = -0.6 },
		{ x = -22, z = 60, cap = 0.1 },
		{ x = 64, z = 28, cap = -1.3 },
		{ x = -70, z = -30, cap = 1.4 },
	},
	feux = {
		{ x = -44, z = 50 },
		{ x = 40, z = 60 },
		{ x = 70, z = 18 },
	},
}

-- Une file de chameaux chargés, attachés l'un à l'autre, passe lentement au loin, derrière la lumière.
Camp.CARAVANE = { z = -114, xDebut = -110, xFin = 110, nombre = 7, ecart = 10, vitesse = 2.2 }

-- Distance horizontale d'un point au chemin, de l'apparition jusqu'à la lumière.
function Camp.distanceAuChemin(x: number, z: number): number
	local zProche = math.clamp(z, Camp.LUMIERE.z, Camp.APPARITION.z)
	local dx, dz = x - Camp.APPARITION.x, z - zProche
	return math.sqrt(dx * dx + dz * dz)
end

-- Vrai si un disque de rayon r empiète sur la zone de la rencontre.
function Camp.dansRencontre(x: number, z: number, r: number): boolean
	local zone = Camp.ZONE_RENCONTRE
	return x + r > zone.xMin and x - r < zone.xMax and z + r > zone.zMin and z - r < zone.zMax
end

-- Position d'un tapis du feu.
function Camp.positionTapis(tapis: { angle: number, distance: number }): Point
	return {
		x = Camp.FEU.x + math.cos(tapis.angle) * tapis.distance,
		z = Camp.FEU.z + math.sin(tapis.angle) * tapis.distance,
	}
end

return Camp
