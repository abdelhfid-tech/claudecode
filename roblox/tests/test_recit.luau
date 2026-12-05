local Outils = require("./outils")
local Recit = require("../src/shared/Recit")
local Camp = require("../src/shared/Camp")
local Config = require("../src/shared/Config")
local Textes = require("../src/shared/Textes")

local test, egal, vrai = Outils.test, Outils.egal, Outils.vrai

Outils.section("Récit")

local GENRES = {
	titre = true,
	nar = true,
	dit = true,
	citation = true,
	choix = true,
	demander = true,
	codex = true,
	son = true,
	objectif = true,
}
local COMPAGNONS = { "khalid", "qaqa", "dirar" }

-- Toutes les étapes de toutes les scènes, avec le nom de la scène pour les messages.
local function etapes(): { { scene: string, e: { [any]: any } } }
	local liste = {}
	for nom, scene in Recit.SCENES do
		for _, e in Recit.toutesLesEtapes(scene) do
			table.insert(liste, { scene = nom, e = e })
		end
	end
	return liste
end

local function estTexte(t: any): boolean
	return type(t) == "table" and type(t.fr) == "string" and t.fr ~= "" and type(t.en) == "string" and t.en ~= ""
end

-- Tous les textes du récit, scènes, objectifs, codex et noms compris.
local function textes(): { { quoi: string, t: Recit.Texte } }
	local liste = {}
	local function ajouter(quoi: string, valeur: any)
		if type(valeur) ~= "table" then
			return
		end
		if valeur.fr ~= nil then
			table.insert(liste, { quoi = quoi, t = valeur })
			return
		end
		for cle, sous in valeur do
			ajouter(quoi .. "." .. tostring(cle), sous)
		end
	end
	ajouter("SCENES", Recit.SCENES)
	ajouter("OBJECTIFS", Recit.OBJECTIFS)
	ajouter("CODEX", Recit.CODEX)
	ajouter("PERSONNAGES", Recit.PERSONNAGES)
	ajouter("ETOILES", Recit.ETOILES)
	ajouter("ETOILES_REPERE", Recit.ETOILES_REPERE)
	return liste
end

test("chaque étape a un genre connu", function()
	for _, x in etapes() do
		vrai(GENRES[x.e[1]], x.scene .. " : étape « " .. tostring(x.e[1]) .. " » inconnue")
	end
end)

test("chaque texte existe en français et en anglais", function()
	for _, x in textes() do
		vrai(estTexte(x.t), x.quoi)
	end
end)

test("chaque réplique a un personnage connu, et son destinataire aussi", function()
	for _, x in etapes() do
		if x.e[1] == "dit" then
			vrai(Recit.PERSONNAGES[x.e[2]], x.scene .. " : personnage " .. tostring(x.e[2]))
			vrai(estTexte(x.e[3]), x.scene .. " : réplique de " .. tostring(x.e[2]))
			if x.e[4] ~= nil then
				vrai(Recit.PERSONNAGES[x.e[4]], x.scene .. " : destinataire " .. tostring(x.e[4]))
			end
		end
	end
end)

test("chaque feuillet, objectif et son appelé existe", function()
	for _, x in etapes() do
		local genre, id = x.e[1], x.e[2]
		if genre == "codex" then
			vrai(Recit.CODEX[id], x.scene .. " : feuillet " .. tostring(id))
		elseif genre == "objectif" then
			vrai(Recit.OBJECTIFS[id], x.scene .. " : objectif " .. tostring(id))
		elseif genre == "son" then
			vrai(Config.SONS[id] ~= nil, x.scene .. " : son " .. tostring(id))
		end
	end
end)

test("une citation est donnée avec sa source", function()
	local vues = 0
	for _, x in etapes() do
		if x.e[1] == "citation" then
			vues += 1
			vrai(estTexte(x.e[2]), x.scene .. " : texte de la citation")
			vrai(estTexte(x.e[3]), x.scene .. " : source de la citation")
		end
	end
	vrai(vues > 0, "le départ cite Khâlid")
end)

test("un choix a une seule bonne réponse ; on peut toujours prendre congé d'une question", function()
	for _, x in etapes() do
		if x.e[1] == "choix" then
			local justes = 0
			for _, o in x.e[3] do
				vrai(estTexte(o.texte), x.scene .. " : texte d'une option")
				if o.juste then
					justes += 1
				end
			end
			egal(justes, 1, x.scene .. " : bonnes réponses")
		elseif x.e[1] == "demander" then
			vrai(estTexte(x.e[2]), x.scene .. " : intitulé des questions")
			vrai(#x.e[3] >= 1, x.scene .. " : au moins une question")
			for _, o in x.e[3] do
				vrai(estTexte(o.texte) and type(o.suite) == "table", x.scene .. " : question sans réponse")
			end
		end
	end
end)

test("à chaque personnage à qui l'on parle, sa scène et sa place au camp", function()
	for _, id in Recit.PARLER do
		local scene = Recit.sceneDe(id, "marche")
		vrai(scene and Recit.SCENES[scene], id .. " n'a pas de scène")
		vrai(Recit.PERSONNAGES[id], id .. " n'est pas un personnage")
	end
	for id in Recit.PERSONNAGES do
		vrai(Recit.CAMP[id], id .. " n'a pas de place au camp")
	end
end)

test("au camp, Râfi' tient le conseil ; ensuite, il dit sa réplique ; Khâlid écoute", function()
	egal(Recit.sceneDe("rafi", "camp"), "conseil")
	egal(Recit.sceneDe("rafi", "lisiere"), "rafi")
	egal(Recit.sceneDe("qaqa", "camp"), "qaqa")
	egal(Recit.sceneDe("khalid", "camp"), nil)
	egal(Recit.sceneDe("inconnu", "camp"), nil)
end)

-- Lignes rouges : les Compagnons n'ont pas de visage ; Râfi' reste sous son litham.
test("les Compagnons ont une lumière pour visage, Râfi' son litham", function()
	for _, id in COMPAGNONS do
		egal(Recit.PERSONNAGES[id].voile, "lumiere", id)
	end
	egal(Recit.PERSONNAGES.rafi.voile, "litham", "rafi")
	for id, p in Recit.PERSONNAGES do
		vrai(p.voile == "lumiere" or p.voile == "litham" or p.voile == "visage", id .. " : voile " .. tostring(p.voile))
		if p.voile == "lumiere" then
			vrai(table.find(COMPAGNONS, id), id .. " a une lumière pour visage sans être un Compagnon de la liste")
		end
	end
end)

-- Ligne rouge : pas d'écriture arabe avant l'essai de rendu et la relecture.
test("aucune écriture arabe", function()
	local function arabe(s: string): boolean
		for _, c in utf8.codes(s) do
			if
				(c >= 0x0600 and c <= 0x06FF)
				or (c >= 0x0750 and c <= 0x077F)
				or (c >= 0x08A0 and c <= 0x08FF)
				or (c >= 0xFB50 and c <= 0xFDFF)
				or (c >= 0xFE70 and c <= 0xFEFF)
			then
				return true
			end
		end
		return false
	end
	for _, x in textes() do
		vrai(not arabe(x.t.fr) and not arabe(x.t.en), x.quoi)
	end
end)

-- Décision 12 : les citations des sabres et « Romains… diable » restent hors de l'épisode Roblox.
test("ni sabres ni diable dans le récit", function()
	for _, x in textes() do
		for _, mot in { "diable", "devil", "sabre", "saber", "épée", "sword" } do
			local fr, en = string.lower(x.t.fr), string.lower(x.t.en)
			vrai(string.find(fr, mot, 1, true) == nil and string.find(en, mot, 1, true) == nil, x.quoi .. " contient " .. mot)
		end
	end
end)

test("les gens du camp tiennent dans le camp, loin des tentes, des chameaux et du feu", function()
	local function distance(a: { x: number, z: number }, b: { x: number, z: number }): number
		return math.sqrt((a.x - b.x) ^ 2 + (a.z - b.z) ^ 2)
	end
	local l = Camp.LIMITES
	for id, p in Recit.CAMP do
		vrai(p.x > l.xMin and p.x < l.xMax and p.z > l.zMin and p.z < l.zMax, id .. " est hors limites")
		vrai(not Camp.dansRencontre(p.x, p.z, 2), id .. " est dans la zone de rencontre")
		vrai(distance(p, Camp.FEU) >= 3, id .. " est dans le feu")
		for i, t in Camp.TENTES do
			vrai(distance(p, t) >= 10.5, id .. " est dans la tente " .. i)
		end
		for i, c in Camp.CHAMEAUX do
			vrai(distance(p, c) >= 5, id .. " est sur le chameau " .. i)
		end
		for autre, q in Recit.CAMP do
			if autre ~= id then
				vrai(distance(p, q) >= 3, id .. " et " .. autre .. " se marchent dessus")
			end
		end
	end
end)

test("la lisière : avant la rencontre, et seuls la tête de colonne et le guide y vont", function()
	local centre, rayon = Recit.LISIERE.centre, Recit.LISIERE.rayon
	vrai(not Camp.dansRencontre(centre.x, centre.z, rayon), "la lisière touche la zone de rencontre")
	for id, p in Recit.LISIERE.places do
		vrai(id == "rafi" or table.find(COMPAGNONS, id), id .. " n'a rien à faire à la lisière")
		vrai(not Camp.dansRencontre(p.x, p.z, 1), id .. " attend dans la zone de rencontre")
	end
	-- On entend Dirâr parler de l'eau des rochers après la lisière et avant le Mirage.
	vrai(Recit.DUNES_Z < centre.z and Recit.DUNES_Z > Camp.ZONE_RENCONTRE.zMax, "DUNES_Z mal placé")
end)

-- La tête de la colonne ne disparaît pas : elle attend au-delà de la lumière, puis revient.
test("la tête de la colonne attend en vue, puis revient au-devant des témoins", function()
	local l = Camp.LIMITES
	for _, id in { "khalid", "rafi", "dirar", "qaqa" } do
		local h, r = Recit.HALTE[id], Recit.RETOUR[id]
		vrai(h and r, id .. " n'a pas de halte ou de retour")
		vrai(h.x > l.xMin + 2 and h.x < l.xMax - 2 and h.z > l.zMin + 2 and h.z < l.zMax - 2, id .. " attend contre les limites")
		vrai(h.z < Camp.LUMIERE.z, id .. " n'attend pas au-delà de la lumière")
		vrai(not Camp.dansRencontre(h.x, h.z, 1.5), id .. " attend là où surgissent les chimères")
		-- Au retour : devant la ligne des témoins (z = -56), là où se tenait le Mirage.
		vrai(r.z < -60 and r.z > Camp.LUMIERE.z, id .. " revient trop près ou trop loin")
	end
	for a, p in Recit.HALTE do
		for b, q in Recit.HALTE do
			vrai(a == b or math.sqrt((p.x - q.x) ^ 2 + (p.z - q.z) ^ 2) >= 3, a .. " et " .. b .. " se marchent dessus")
		end
	end
	for _, q in Recit.CHEMIN_TETE do
		vrai(q.x > l.xMin and q.x < l.xMax and q.z > l.zMin and q.z < l.zMax, "le chemin sort des limites")
	end
end)

test("chaque quête mène quelque part : un personnage du camp, ou un point dans les limites", function()
	for id in Recit.OBJECTIFS do
		local c = Recit.CIBLES[id]
		vrai(c, id .. " n'a pas de cible")
		if c.qui then
			vrai(Recit.PERSONNAGES[c.qui], id .. " : personnage " .. c.qui)
		else
			local l = Camp.LIMITES
			vrai(c.x > l.xMin and c.x < l.xMax and c.z > l.zMin and c.z < l.zMax, id .. " : cible hors limites")
		end
	end
end)

-- La boussole des étoiles du jeu : huit caps, de l'est dans le sens des aiguilles d'une montre.
test("la boussole : on marche vers la lumière au coucher d'al-'Ayyûq, al-Jady au nord", function()
	egal(#Recit.ETOILES, 8, "étoiles")
	egal(Recit.ETOILES[Recit.etoileVers(0, -1)].dir.fr, "nord-ouest", "vers la lumière")
	egal(Recit.ETOILES[Recit.etoileVers(0, 1)].dir.fr, "sud-est", "vers le camp")
	egal(Recit.ETOILES[Recit.etoileVers(1, 0)].dir.fr, "nord-est", "vers +X")
	egal(Recit.ETOILES[Recit.etoileVers(-1, 0)].dir.fr, "sud-ouest", "vers -X")
	egal(Recit.ETOILES[Recit.etoileVers(1, -1)].dir.fr, "nord", "en haut à droite de la carte")
	egal(Recit.ETOILES[7].nom.fr, "al-Jady", "le nord")
	egal(Recit.ETOILES[3].nom.fr, "Suhayl", "le sud")
	-- Sur la carte, -Z est en haut : l'étoile du nord-ouest y est, le nord un huitième de tour à droite.
	vrai(math.abs(Recit.angleEtoile(6)) < 1e-9, "nord-ouest en haut")
	vrai(math.abs(Recit.angleEtoile(7) - math.pi / 4) < 1e-9, "nord en haut à droite")
	for i = 1, 8 do
		-- Un pas dans la direction où l'étoile i est dessinée allume bien l'étoile i.
		local a = Recit.angleEtoile(i)
		egal(Recit.etoileVers(math.sin(a), -math.cos(a)), i, "étoile " .. i)
	end
end)

test("le cap regarde vers le point voulu", function()
	-- CFrame.lookAt regarde vers -Z : de (0, 0) vers (0, -10), le cap est nul.
	vrai(math.abs(Recit.cap(0, 0, { x = 0, z = -10 })) < 1e-9, "vers -Z")
	vrai(math.abs(Recit.cap(0, 0, { x = -10, z = 0 }) - math.pi / 2) < 1e-9, "vers -X")
end)

-- Chaque clé t("…") du client existe dans Textes : sans Studio, c'est ici qu'on attrape l'oubli.
test("chaque texte d'interface appelé par le client existe", function()
	local fs = require("@lune/fs")
	local connues = {}
	for _, cle in Textes.cles("fr") do
		connues[cle] = true
	end
	for _, nom in fs.readDir("src/client") do
		local source = fs.readFile("src/client/" .. nom)
		for cle in string.gmatch(source, "%f[%w_]t%(\"([%w_]+)\"%)") do
			vrai(connues[cle], nom .. " : t(\"" .. cle .. "\") n'existe pas")
		end
	end
end)
