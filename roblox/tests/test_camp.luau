local Outils = require("./outils")
local Camp = require("../src/shared/Camp")

local test, vrai, faux = Outils.test, Outils.vrai, Outils.faux

Outils.section("Camp")

-- Rayons au sol : ce qu'occupe chaque objet, pour vérifier qu'il ne gêne pas.
local RAYON_TENTE = 10.5
local RAYON_CHAMEAU = 4.5
local RAYON_JARRES = 2.5
local RAYON_ACACIA = 3

local function distance(a: { x: number, z: number }, b: { x: number, z: number }): number
	return math.sqrt((a.x - b.x) ^ 2 + (a.z - b.z) ^ 2)
end

local function objets(): { { nom: string, x: number, z: number, r: number } }
	local liste = {}
	for i, t in Camp.TENTES do
		table.insert(liste, { nom = "tente " .. i, x = t.x, z = t.z, r = RAYON_TENTE })
	end
	for i, c in Camp.CHAMEAUX do
		table.insert(liste, { nom = "chameau " .. i, x = c.x, z = c.z, r = RAYON_CHAMEAU })
	end
	for i, j in Camp.JARRES do
		table.insert(liste, { nom = "jarres " .. i, x = j.x, z = j.z, r = RAYON_JARRES })
	end
	for i, a in Camp.ACACIAS do
		table.insert(liste, { nom = "acacia " .. i, x = a.x, z = a.z, r = RAYON_ACACIA })
	end
	for i, p in Camp.PIERRES do
		table.insert(liste, { nom = "pierre " .. i, x = p.x, z = p.z, r = p.r })
	end
	for i, b in Camp.BUISSONS do
		table.insert(liste, { nom = "buisson " .. i, x = b.x, z = b.z, r = b.r })
	end
	return liste
end

test("le chemin de l'apparition à la lumière reste dégagé", function()
	for _, o in objets() do
		vrai(Camp.distanceAuChemin(o.x, o.z) >= o.r + 4, o.nom .. " est sur le chemin")
	end
end)

test("rien n'est posé là où surgissent les murmures", function()
	for _, o in objets() do
		faux(Camp.dansRencontre(o.x, o.z, o.r), o.nom .. " est dans la zone de rencontre")
	end
end)

test("tout le camp tient dans les limites de l'essai", function()
	local l = Camp.LIMITES
	for _, o in objets() do
		vrai(o.x > l.xMin and o.x < l.xMax and o.z > l.zMin and o.z < l.zMax, o.nom .. " est hors limites")
	end
end)

test("les camps lointains sont bien derrière les limites", function()
	local l = Camp.LIMITES
	for i, t in Camp.CAMPS_LOINTAINS.tentes do
		vrai(t.x < l.xMin - 8 or t.x > l.xMax + 8 or t.z < l.zMin - 8 or t.z > l.zMax + 8, "tente lointaine " .. i)
	end
end)

test("les tentes ne se chevauchent pas et laissent le feu libre", function()
	for i, a in Camp.TENTES do
		vrai(distance(a, Camp.FEU) > RAYON_TENTE + 4, "tente " .. i .. " trop près du feu")
		vrai(distance(a, Camp.APPARITION) > RAYON_TENTE + 4, "tente " .. i .. " sur l'apparition")
		for j, b in Camp.TENTES do
			if i < j then
				vrai(distance(a, b) > 2 * RAYON_TENTE - 2, "tentes " .. i .. " et " .. j)
			end
		end
	end
end)

test("les tapis entourent le feu sans couvrir l'apparition", function()
	for i, tapis in Camp.TAPIS_DU_FEU do
		local p = Camp.positionTapis(tapis)
		vrai(math.abs(distance(p, Camp.FEU) - tapis.distance) < 1e-6, "tapis " .. i)
		vrai(distance(p, Camp.APPARITION) > 6, "tapis " .. i .. " sur l'apparition")
	end
end)

test("la caravane de l'horizon passe derrière la limite nord", function()
	vrai(Camp.CARAVANE.z < Camp.LIMITES.zMin - 5)
	vrai(Camp.CARAVANE.xDebut < Camp.CARAVANE.xFin)
	vrai(Camp.CARAVANE.nombre * Camp.CARAVANE.ecart < Camp.CARAVANE.xFin - Camp.CARAVANE.xDebut)
end)

return true
