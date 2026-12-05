--!strict
-- La mini-carte et la boussole des étoiles du jeu, réunies en un cadran, comme dans la démo web
-- (demo/index.html, dessinerBoussole) :
--   - au centre, la carte autour du joueur, la lumière (-Z) toujours en haut : les tentes tournées
--     vers le feu, les chameaux, le feu, la lumière ; les gens du camp dans leur couleur (une lueur
--     pour les Compagnons), les autres témoins en blanc ; toi, une flèche blanche ;
--   - la quête en or : un losange qui clignote, ou une flèche sur le bord quand elle est hors de la
--     carte ; à la lisière, le cercle où mener l'armée ;
--   - sur l'anneau, les huit étoiles de la boussole du jeu (Recit.ETOILES) : celle vers laquelle
--     mène la quête s'allume, et son nom s'écrit dessous. Noms en lettres latines seulement.
-- Caché pendant le combat et à la fin, et quand une scène, la carte du chapitre ou le codex est à
-- l'écran. Rien que des cadres : aucune image à téléverser.

local Players = game:GetService("Players")
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local RunService = game:GetService("RunService")

local Isnad = ReplicatedStorage:WaitForChild("Isnad")
local Recit = require(Isnad:WaitForChild("Recit"))
local Camp = require(Isnad:WaitForChild("Camp"))
local H = require(script.Parent:WaitForChild("Habillage"))

local reseau = ReplicatedStorage:WaitForChild("IsnadReseau")
local joueur = Players.LocalPlayer

local Carte = {}

-- Les mesures du cadran, en pixels (avant l'échelle de l'écran), les mêmes que la démo.
local TAILLE = 150 -- le cadran
local BORD = 72 -- rayon de l'anneau des étoiles
local RAYON_CARTE = 50 -- rayon de la carte
local RAYON_ETOILES = 61 -- où se posent les étoiles
local VUE = 34 -- studs entre toi et le bord de la carte
local K = RAYON_CARTE / VUE -- pixels par stud

local SABLE_CLAIR = Color3.fromHex("#8d735e")
local SABLE_SOMBRE = Color3.fromHex("#5b4640")
local TOILE = Color3.fromHex("#2a1c1a")
local ROBE_CHAMEAU = Color3.fromHex("#c8955f")
local FEU = Color3.fromRGB(255, 150, 60)
local LUMIERE = Color3.fromRGB(255, 233, 168)
local LUMIERE_COEUR = Color3.fromHex("#fff3c8")
local LUEUR_COMPAGNON = Color3.fromHex("#fff1c4")
local ETOILE = Color3.fromRGB(220, 226, 255)

type Chose = { objet: GuiObject, x: number, z: number }

export type Options = {
	langue: string,
	parent: Instance, -- le cadre de l'interface (avec son échelle)
	objectif: () -> string?, -- la quête en cours (Dialogue.objectif)
	occupe: () -> boolean, -- une scène ou le codex est-il à l'écran ? (Dialogue.occupe)
}

---------------------------------------------------------------------------
-- Formes
---------------------------------------------------------------------------

local function cadre(nom: string, parent: Instance, l: number, h: number, couleur: Color3, transparence: number?): Frame
	local f = Instance.new("Frame")
	f.Name = nom
	f.AnchorPoint = Vector2.new(0.5, 0.5)
	f.Size = UDim2.fromOffset(l, h)
	f.BackgroundColor3 = couleur
	f.BackgroundTransparency = transparence or 0
	f.BorderSizePixel = 0
	f.Parent = parent
	return f
end

local function arrondir(f: GuiObject)
	local c = Instance.new("UICorner")
	c.CornerRadius = UDim.new(0.5, 0)
	c.Parent = f
end

local function rond(nom: string, parent: Instance, diametre: number, couleur: Color3, transparence: number?): Frame
	local f = cadre(nom, parent, diametre, diametre, couleur, transparence)
	arrondir(f)
	return f
end

local function contour(f: GuiObject, epaisseur: number, couleur: Color3?): UIStroke
	local s = Instance.new("UIStroke")
	s.Thickness = epaisseur
	s.Color = couleur or H.TRAIT
	s.ApplyStrokeMode = Enum.ApplyStrokeMode.Border
	s.Parent = f
	return s
end

-- Une lueur : trois disques de plus en plus clairs (Roblox n'a pas de flou).
local function lueur(nom: string, parent: Instance, rayon: number, couleur: Color3, force: number): Frame
	local f = cadre(nom, parent, rayon * 2, rayon * 2, couleur, 1)
	for i, part in { 1, 0.66, 0.36 } do
		local d = rond("Halo" .. i, f, rayon * 2 * part, couleur, 1 - force * (0.22 + 0.24 * i))
		d.Position = UDim2.fromScale(0.5, 0.5)
	end
	return f
end

-- Un chevron (Λ) : deux bâtonnets arrondis qui se rejoignent à la pointe, un trait sombre dessous.
-- Tourné avec Rotation, il montre une direction.
local function chevron(nom: string, parent: Instance, taille: number, couleur: Color3): Frame
	local f = cadre(nom, parent, taille, taille, couleur, 1)
	local pointe = -taille * 0.42
	local ouverture = math.rad(34)
	for _, couche in {
		{ nom = "Ombre", couleur = H.TRAIT, large = 5.5, long = taille * 0.82, z = 1 },
		{ nom = "Bras", couleur = couleur, large = 3, long = taille * 0.74, z = 2 },
	} do
		for _, sens in { 1, -1 } do
			local a = ouverture * sens
			local b = cadre(couche.nom, f, couche.large, couche.long, couche.couleur)
			b.ZIndex = couche.z
			arrondir(b)
			-- le haut du bâtonnet à la pointe, le bas qui s'écarte
			b.Position = UDim2.new(0.5, -couche.long / 2 * math.sin(a), 0.5, pointe + couche.long / 2 * math.cos(a))
			b.Rotation = math.deg(a)
		end
	end
	return f
end

-- Un losange : un carré tourné d'un quart de droit.
local function losange(nom: string, parent: Instance, cote: number, couleur: Color3): Frame
	local f = cadre(nom, parent, cote, cote, couleur)
	f.Rotation = 45
	contour(f, 2)
	return f
end

-- Une étoile à quatre branches, comme celles de la boussole du jeu : un losange et une croix fine.
local function etoile(nom: string, parent: Instance, taille: number, couleur: Color3): Frame
	local f = cadre(nom, parent, taille, taille, couleur, 1)
	for _, dim in { Vector2.new(taille * 0.2, taille), Vector2.new(taille, taille * 0.2) } do
		local b = cadre("Branche", f, dim.X, dim.Y, couleur)
		b.Position = UDim2.fromScale(0.5, 0.5)
		arrondir(b)
	end
	local coeur = cadre("Coeur", f, taille * 0.42, taille * 0.42, couleur)
	coeur.Position = UDim2.fromScale(0.5, 0.5)
	coeur.Rotation = 45
	return f
end

local function teinterEtoile(f: Frame, couleur: Color3, transparence: number)
	for _, d in f:GetDescendants() do
		if d:IsA("Frame") then
			d.BackgroundColor3 = couleur
			d.BackgroundTransparency = transparence
		end
	end
end

---------------------------------------------------------------------------
-- Démarrer
---------------------------------------------------------------------------

function Carte.demarrer(o: Options): Frame
	local function tx(texte: any): string
		return Recit.texte(texte, o.langue)
	end

	local boussole = Instance.new("Frame")
	boussole.Name = "Boussole"
	boussole.AnchorPoint = Vector2.new(1, 0)
	boussole.BackgroundTransparency = 1
	boussole.Size = UDim2.fromOffset(200, 0)
	boussole.AutomaticSize = Enum.AutomaticSize.Y
	boussole.Visible = false
	boussole.Parent = o.parent
	local pile = Instance.new("UIListLayout")
	pile.HorizontalAlignment = Enum.HorizontalAlignment.Center
	pile.Padding = UDim.new(0, 2)
	pile.SortOrder = Enum.SortOrder.LayoutOrder
	pile.Parent = boussole

	-- Le cadran : l'anneau de nuit, la carte au centre, les étoiles sur l'anneau.
	local cadran = Instance.new("Frame")
	cadran.Name = "Cadran"
	cadran.LayoutOrder = 1
	cadran.BackgroundTransparency = 1
	cadran.Size = UDim2.fromOffset(TAILLE, TAILLE)
	cadran.Parent = boussole
	local CENTRE = UDim2.fromScale(0.5, 0.5)

	local anneau = rond("Anneau", cadran, BORD * 2, H.TRAIT)
	anneau.Position = CENTRE
	anneau.ZIndex = 1
	local nuit = rond("Nuit", anneau, (BORD - 3) * 2, Color3.new(1, 1, 1))
	nuit.Position = CENTRE
	H.degrade(nuit, Color3.fromHex("#30358a"), Color3.fromHex("#1c1e55"))

	-- La carte : un groupe arrondi, qui coupe ce qui dépasse du disque.
	local carte = Instance.new("CanvasGroup")
	carte.Name = "Carte"
	carte.AnchorPoint = Vector2.new(0.5, 0.5)
	carte.Position = CENTRE
	carte.Size = UDim2.fromOffset(RAYON_CARTE * 2, RAYON_CARTE * 2)
	carte.BackgroundTransparency = 1
	carte.ZIndex = 2
	carte.Parent = cadran
	arrondir(carte)

	local sol = cadre("Sol", carte, RAYON_CARTE * 2, RAYON_CARTE * 2, Color3.new(1, 1, 1))
	sol.Position = CENTRE
	sol.ZIndex = 1
	H.degrade(sol, SABLE_CLAIR, SABLE_SOMBRE)

	-- Les choses du sol, posées une fois ; on les déplace avec le joueur. (L'écran trie par frères :
	-- la profondeur d'un cadre vaut pour tout ce qu'il contient.)
	local choses: { Chose } = {}
	local function poser(objet: GuiObject, x: number, z: number, profondeur: number)
		objet.ZIndex = profondeur
		table.insert(choses, { objet = objet, x = x, z = z })
	end

	poser(lueur("Lumiere", carte, 16, LUMIERE, 1), Camp.LUMIERE.x, Camp.LUMIERE.z, 2)
	poser(rond("CoeurLumiere", carte, 6.4, LUMIERE_COEUR), Camp.LUMIERE.x, Camp.LUMIERE.z, 2)

	local lisiere = rond("Lisiere", carte, Recit.LISIERE.rayon * 2 * K, H.OR, 1)
	local traitLisiere = contour(lisiere, 2.5, H.OR_CLAIR)
	poser(lisiere, Recit.LISIERE.centre.x, Recit.LISIERE.centre.z, 2)

	local feu = Vector3.new(Camp.FEU.x, 0, Camp.FEU.z)
	for i, p in Camp.TENTES do
		local tente = cadre("Tente" .. i, carte, Camp.TENTE.largeur * K, Camp.TENTE.profondeur * K, TOILE)
		local vers = feu - Vector3.new(p.x, 0, p.z)
		tente.Rotation = math.deg(math.atan2(vers.X, -vers.Z)) -- l'ouverture vers le feu
		local rideau = cadre("Rideau", tente, Camp.TENTE.largeur * K, 2, H.BRIQUE_SOMBRE)
		rideau.Position = CENTRE
		poser(tente, p.x, p.z, 3)
	end
	for i, m in Camp.CHAMEAUX do
		poser(rond("Chameau" .. i, carte, 5.2, ROBE_CHAMEAU), m.x, m.z, 3)
	end
	poser(lueur("Feu", carte, 9, FEU, 1), Camp.FEU.x, Camp.FEU.z, 4)

	-- La quête : un losange d'or sur la carte, une flèche d'or sur le bord quand elle est loin.
	local quete = losange("Quete", carte, 9, H.OR)
	quete.ZIndex = 8
	local fleche = chevron("Fleche", carte, 16, H.OR)
	fleche.ZIndex = 8

	-- Toi, au centre de la carte.
	local moi = chevron("Moi", carte, 17, H.BLANC)
	moi.Position = CENTRE
	moi.ZIndex = 9

	-- Le bord d'or de la carte.
	local bordCarte = rond("Bord", cadran, (RAYON_CARTE + 1) * 2, H.OR, 1)
	bordCarte.Position = CENTRE
	bordCarte.ZIndex = 3
	contour(bordCarte, 2.5, H.OR)

	-- Les huit étoiles. Al-Jady, l'étoile du nord, un peu plus grande.
	local etoiles: { Frame } = {}
	for i = 1, 8 do
		local a = Recit.angleEtoile(i)
		local e = etoile("Etoile" .. i, cadran, if i == 7 then 13 else 10, ETOILE)
		e.Position = UDim2.new(0.5, math.sin(a) * RAYON_ETOILES, 0.5, -math.cos(a) * RAYON_ETOILES)
		e.ZIndex = 3
		etoiles[i] = e
	end
	-- L'étoile allumée : une grande étoile d'or dans sa lueur, posée sur celle qu'on allume.
	local allumee = lueur("Allumee", cadran, 13, LUMIERE, 0.9)
	allumee.ZIndex = 4
	local grande = etoile("Grande", allumee, 19, LUMIERE)
	grande.Position = CENTRE
	grande.ZIndex = 4

	-- Le nom de l'étoile et son cap, ou le repère du jeu quand il n'y a pas de quête.
	local nom = H.texte("Nom", boussole, H.TITRE, 16, H.OR_CLAIR)
	nom.LayoutOrder = 2
	nom.Size = UDim2.new(1, 0, 0, 0)
	nom.AutomaticSize = Enum.AutomaticSize.Y
	nom.TextXAlignment = Enum.TextXAlignment.Center
	H.contourTexte(nom, 2)
	local cap = H.texte("Cap", boussole, H.LECTURE_GRASSE, 13, H.CREME)
	cap.LayoutOrder = 3
	cap.Size = UDim2.new(1, 0, 0, 0)
	cap.AutomaticSize = Enum.AutomaticSize.Y
	cap.TextXAlignment = Enum.TextXAlignment.Center
	H.contourTexte(cap, 1.5)

	-- Les gens : un point par personnage du camp, un par autre témoin.
	local points: { [Instance]: Frame } = {}
	local function point(cle: Instance, couleur: Color3, compagnon: boolean): Frame
		local p = points[cle]
		if p then
			return p
		end
		p = cadre("Point", carte, 14, 14, couleur, 1)
		if compagnon then
			local halo = rond("Halo", p, 13, LUEUR_COMPAGNON, 0.5)
			halo.Position = CENTRE
		end
		local d = rond("Pastille", p, 7.2, couleur)
		d.Position = CENTRE
		d.ZIndex = 2
		contour(d, 1.6)
		p.ZIndex = 6
		points[cle] = p
		return p
	end
	local function oublier(vus: { [Instance]: boolean })
		for cle, p in points do
			if not vus[cle] then
				p:Destroy()
				points[cle] = nil
			end
		end
	end

	local function racineDe(modele: Instance?): BasePart?
		if modele and modele:IsA("Model") then
			return modele.PrimaryPart or modele:FindFirstChild("HumanoidRootPart") :: BasePart?
		end
		return nil
	end

	local function personnage(id: string): BasePart?
		local dossier = workspace:FindFirstChild("IsnadPersonnages")
		if not dossier then
			return nil
		end
		for _, m in dossier:GetChildren() do
			if m:GetAttribute("Personnage") == id then
				return racineDe(m)
			end
		end
		return nil
	end

	-- Où mène la quête : un personnage du camp, ou un point du sol.
	local function cible(): Vector3?
		local id = o.objectif()
		local c = id and Recit.CIBLES[id]
		if not c then
			return nil
		end
		if c.qui then
			local r = personnage(c.qui)
			return if r then r.Position else nil
		end
		return Vector3.new(c.x or 0, 0, c.z or 0)
	end

	local cleTexte = ""
	local function majTexte(i: number)
		local cle = o.langue .. i
		if cle == cleTexte then
			return
		end
		cleTexte = cle
		local e = Recit.ETOILES[i]
		nom.Text = if e then tx(e.nom) else ""
		nom.Visible = e ~= nil
		cap.Text = if e then tx(e.dir) else tx(Recit.ETOILES_REPERE)
	end

	local function dessiner()
		local phase = reseau:GetAttribute("Phase")
		local perso = joueur.Character
		local racine = racineDe(perso)
		local voir = racine ~= nil
			and (phase == "camp" or phase == "lisiere" or phase == "depart" or phase == "marche" or phase == "defait")
			and not o.occupe()
		boussole.Visible = voir
		if not voir or not racine then
			return
		end
		local ici = racine.Position
		local function ecran(x: number, z: number): (number, number)
			return RAYON_CARTE + (x - ici.X) * K, RAYON_CARTE + (z - ici.Z) * K
		end
		local clic = math.floor(os.clock() * 3) % 2 == 0

		for _, c in choses do
			local x, y = ecran(c.x, c.z)
			c.objet.Position = UDim2.fromOffset(x, y)
		end
		lisiere.Visible = phase == "lisiere"
		traitLisiere.Color = if clic then H.OR_CLAIR else H.OR_SOMBRE

		-- Les gens du camp, puis les autres témoins.
		local vus: { [Instance]: boolean } = {}
		local dossier = workspace:FindFirstChild("IsnadPersonnages")
		if dossier then
			for _, m in dossier:GetChildren() do
				local def = Recit.PERSONNAGES[m:GetAttribute("Personnage") :: any]
				local r = racineDe(m)
				if def and r then
					vus[m] = true
					local p = point(m, Color3.fromHex(def.sceau), def.voile == "lumiere")
					local x, y = ecran(r.Position.X, r.Position.Z)
					p.Position = UDim2.fromOffset(x, y)
				end
			end
		end
		for _, autre in Players:GetPlayers() do
			local r = if autre ~= joueur then racineDe(autre.Character) else nil
			if r then
				vus[autre] = true
				local p = point(autre, H.BLANC, false)
				local x, y = ecran(r.Position.X, r.Position.Z)
				p.Position = UDim2.fromOffset(x, y)
			end
		end
		oublier(vus)

		-- Toi : la flèche suit ton regard (0° : vers -Z, en haut).
		local regard = racine.CFrame.LookVector
		moi.Rotation = math.deg(math.atan2(regard.X, -regard.Z))

		-- La quête, et l'étoile vers laquelle elle mène.
		local but = cible()
		local i = 0
		quete.Visible = false
		fleche.Visible = false
		if but then
			local dx, dz = but.X - ici.X, but.Z - ici.Z
			i = Recit.etoileVers(dx, dz)
			local d = math.sqrt(dx * dx + dz * dz) * K
			local teinte = if clic then H.OR_CLAIR else H.OR_SOMBRE
			if d < RAYON_CARTE - 7 then
				local x, y = ecran(but.X, but.Z)
				quete.Position = UDim2.fromOffset(x, y)
				quete.BackgroundColor3 = teinte
				quete.Visible = true
			else
				local a = math.atan2(dx, -dz)
				local r = RAYON_CARTE - 8
				fleche.Position = UDim2.fromOffset(RAYON_CARTE + math.sin(a) * r, RAYON_CARTE - math.cos(a) * r)
				fleche.Rotation = math.deg(a)
				for _, b in fleche:GetChildren() do
					if b:IsA("Frame") and b.Name == "Bras" then
						b.BackgroundColor3 = teinte
					end
				end
				fleche.Visible = true
			end
		end

		-- Les étoiles scintillent ; celle de la quête s'allume.
		local t = os.clock()
		for k, e in etoiles do
			e.Visible = k ~= i
			teinterEtoile(e, ETOILE, 1 - (0.62 + 0.25 * math.sin(t * 3 + k * 1.7)))
		end
		allumee.Visible = i > 0
		if i > 0 then
			allumee.Position = etoiles[i].Position
		end
		majTexte(i)
	end

	RunService.RenderStepped:Connect(dessiner)
	return boussole
end

return Carte
