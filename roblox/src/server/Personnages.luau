-- Les gens du camp de Qurâqir, bâtis par le code comme dans la démo web (demo/index.html,
-- personnage3d) : torse, tête ronde, bras, jambes, puis la robe ou la tunique, le manteau, la
-- coiffe et ce qu'ils portent, d'après src/shared/Recit.luau.
--
-- Les Compagnons n'ont pas de visage : à sa place, une lumière. Râfi' reste sous son litham. Les
-- autres ont un visage simple. Aucun joueur ne joue un Compagnon : ce sont des personnages du
-- décor, ancrés, qu'on ne peut pas pousser ; leur corps est solide, on ne passe pas à travers.
--
-- Chaque personnage est un Model « Personnage_<id> » (attribut Personnage = id) dont toutes les
-- pièces sont soudées à une racine ancrée, au sol, entre les pieds. Ceux à qui l'on peut parler
-- portent une ProximityPrompt (touche E, ou un appui sur téléphone) : le client en écrit le texte
-- dans sa langue, joue la scène et montre la fenêtre de dialogue (src/client/Dialogue.luau).

local ReplicatedStorage = game:GetService("ReplicatedStorage")
local TweenService = game:GetService("TweenService")

local Recit = require(ReplicatedStorage:WaitForChild("Isnad"):WaitForChild("Recit"))

local Personnages = {}

-- La tête de la colonne, qui part devant avec le guide.
Personnages.TETE = { "khalid", "rafi", "dirar", "qaqa" }

local PEAU = Color3.fromHex("#a8744e")
local METAL = Color3.fromHex("#77736e")
local CUIR = Color3.fromHex("#3a2418")
local BOIS = Color3.fromHex("#5c402a")
local NOIR = Color3.fromHex("#1a1412")
local LUMIERE = Color3.fromHex("#fff1c4")

local dossier: Folder
local modeles: { [string]: Model } = {}
local jetons: { [string]: number } = {}

local VERTICAL = CFrame.Angles(0, 0, math.pi / 2) -- l'axe d'un cylindre Roblox est X : on le dresse
local FACE_AVANT = CFrame.Angles(0, math.pi / 2, 0) -- un disque tourné vers -Z
local VERS_LA_COLONNE = math.pi -- tourné vers +Z : vers le camp, d'où vient la colonne

local function couleur(hex: string?, defaut: Color3): Color3
	if type(hex) == "string" then
		return Color3.fromHex(hex)
	end
	return defaut
end

-- Une pièce soudée à la racine, posée en (x, y, z) dans le repère du personnage (-Z devant).
local function morceau(
	racine: BasePart,
	nom: string,
	forme: Enum.PartType,
	taille: Vector3,
	place: CFrame,
	teinte: Color3,
	materiau: Enum.Material?
): Part
	local p = Instance.new("Part")
	p.Name = nom
	p.Shape = forme
	p.Size = taille
	p.Color = teinte
	p.Material = materiau or Enum.Material.SmoothPlastic
	p.Anchored = false
	p.CanCollide = false
	p.CanTouch = false
	p.CanQuery = false
	p.Massless = true
	p.TopSurface = Enum.SurfaceType.Smooth
	p.BottomSurface = Enum.SurfaceType.Smooth
	p.CFrame = racine.CFrame * place
	local soudure = Instance.new("Weld")
	soudure.Part0 = racine
	soudure.Part1 = p
	soudure.C0 = place
	soudure.Parent = p
	p.Parent = racine.Parent
	return p
end

local function boite(racine: BasePart, nom: string, l: number, h: number, p: number, x: number, y: number, z: number, teinte: Color3, materiau: Enum.Material?): Part
	return morceau(racine, nom, Enum.PartType.Block, Vector3.new(l, h, p), CFrame.new(x, y, z), teinte, materiau)
end

-- Un cylindre debout : rayon, hauteur, centre.
local function colonne(racine: BasePart, nom: string, r: number, h: number, x: number, y: number, z: number, teinte: Color3, materiau: Enum.Material?): Part
	return morceau(racine, nom, Enum.PartType.Cylinder, Vector3.new(h, 2 * r, 2 * r), CFrame.new(x, y, z) * VERTICAL, teinte, materiau)
end

-- Une demi-sphère aplatie (dôme de turban, casque) : une boule déformée par un SpecialMesh.
local function dome(racine: BasePart, nom: string, r: number, ecrase: number, x: number, y: number, z: number, teinte: Color3, materiau: Enum.Material?): Part
	local p = morceau(racine, nom, Enum.PartType.Block, Vector3.new(2 * r, 2 * r, 2 * r), CFrame.new(x, y, z), teinte, materiau)
	local m = Instance.new("SpecialMesh")
	m.MeshType = Enum.MeshType.Sphere
	m.Scale = Vector3.new(1, ecrase, 1)
	m.Parent = p
	return p
end

-- Les pièces du corps qui arrêtent les joueurs, et la caméra de Roblox (qui ne s'avance que devant
-- des pièces solides et visibles) : on ne passe plus à travers les gens. Bras, coiffes, objets et
-- lumière restent sans collision, pour ne pas accrocher.
local CORPS = { Torse = true, Tete = true, Robe = true, Tunique = true, Jambe = true }

local function construire(id: string): Model
	local d = Recit.PERSONNAGES[id]
	local modele = Instance.new("Model")
	modele.Name = "Personnage_" .. id
	modele:SetAttribute("Personnage", id)

	local racine = Instance.new("Part")
	racine.Name = "Racine"
	racine.Size = Vector3.new(1, 1, 1)
	racine.Transparency = 1
	racine.Anchored = true
	racine.CanCollide = false
	racine.CanTouch = false
	racine.CanQuery = false
	racine.CFrame = CFrame.new()
	racine.Parent = modele
	modele.PrimaryPart = racine

	local robe = couleur(d.robe, Color3.fromRGB(120, 100, 80))
	local coiffe = couleur(d.tete, Color3.fromRGB(230, 220, 200))

	boite(racine, "Torse", 2, 2, 1, 0, 3, 0, robe)
	colonne(racine, "Tete", 0.62, 1.2, 0, 4.62, 0, PEAU)
	if d.court then
		colonne(racine, "Tunique", 1.19, 1.7, 0, 2.05, 0, robe)
		local jambes = couleur(d.jambes, robe)
		for _, x in { -0.5, 0.5 } do
			boite(racine, "Jambe", 0.9, 1.3, 0.92, x, 0.85, 0, jambes)
			boite(racine, "Chaussure", 0.95, 0.3, 1, x, 0.15, -0.03, CUIR)
		end
	else
		colonne(racine, "Robe", 1.3, 3.3, 0, 1.65, 0, robe)
	end
	if d.bordure then
		colonne(racine, "Bordure", if d.court then 1.32 else 1.52, 0.24, 0, if d.court then 1.27 else 0.14, 0, couleur(d.bordure, robe))
	end
	for _, x in { -1.5, 1.5 } do
		boite(racine, "Bras", 0.98, 1.7, 0.98, x, 3.1, 0, robe)
		boite(racine, "Main", 0.8, 0.42, 0.8, x, 2.05, 0, PEAU)
	end
	if d.manteau then
		boite(racine, "Manteau", 2.4, if d.court then 3 else 3.9, 0.16, 0, if d.court then 2.75 else 2.3, 0.6, couleur(d.manteau, robe))
	end
	if d.cuirasse then
		boite(racine, "Cuirasse", 2.08, 1.35, 1.1, 0, 3.25, 0, METAL, Enum.Material.Metal)
	end
	if d.chale then
		boite(racine, "Chale", 2.3, 0.45, 1.25, 0, 3.95, 0, coiffe)
	end

	-- La coiffe.
	if d.coiffe == "casque_turban" then
		colonne(racine, "Turban", 0.73, 0.5, 0, 5.18, 0, coiffe)
		dome(racine, "Casque", 0.6, 1.3, 0, 5.5, 0, METAL, Enum.Material.Metal)
	elseif d.coiffe == "casque" then
		dome(racine, "Casque", 0.7, 1.15, 0, 5.05, 0, METAL, Enum.Material.Metal)
		colonne(racine, "Bord", 0.72, 0.16, 0, 5.08, 0, METAL, Enum.Material.Metal)
		boite(racine, "Nasal", 0.12, 0.55, 0.08, 0, 4.85, -0.68, METAL, Enum.Material.Metal)
	elseif d.coiffe == "keffieh" then
		colonne(racine, "Keffieh", 0.7, 0.5, 0, 5.3, 0, coiffe)
		colonne(racine, "Agal", 0.72, 0.13, 0, 5.43, 0, Color3.fromHex("#1c1818"))
		boite(racine, "Pan", 1.5, 1.7, 0.14, 0, 4.55, 0.66, coiffe)
		for _, s in { -1, 1 } do
			boite(racine, "Cote", 0.14, 1.5, 1.2, s * 0.72, 4.6, 0.05, coiffe)
		end
	else
		colonne(racine, "Imama", 0.72, 0.6, 0, 5.25, 0, coiffe)
		dome(racine, "Dome", 0.68, 0.6, 0, 5.5, 0, coiffe)
		if d.coiffe == "imama_queue" then
			boite(racine, "Queue", 0.42, 1.5, 0.12, 0.25, 4.55, 0.66, coiffe)
		end
	end

	-- Le visage : une lumière pour les Compagnons, le litham pour Râfi', un visage simple sinon.
	if d.voile == "lumiere" then
		local f = morceau(racine, "Lumiere", Enum.PartType.Cylinder, Vector3.new(0.06, 1.04, 1.04), CFrame.new(0, 4.62, -0.63) * FACE_AVANT, LUMIERE, Enum.Material.Neon)
		local aura = Instance.new("PointLight")
		aura.Name = "Aura"
		aura.Color = couleur(d.aura, LUMIERE)
		aura.Range = 9
		aura.Brightness = 1.4
		aura.Shadows = false
		aura.Parent = f
	elseif d.voile == "litham" then
		boite(racine, "Litham", 1.34, 1.05, 0.16, 0, 4.5, -0.58, coiffe)
		boite(racine, "Fente", 1.3, 0.2, 0.1, 0, 4.98, -0.66, Color3.fromHex("#3a2c22"))
	else
		for _, x in { -0.22, 0.22 } do
			boite(racine, "Oeil", 0.13, 0.2, 0.04, x, 4.78, -0.63, NOIR)
		end
		if d.barbe then
			boite(racine, "Barbe", 0.86, 0.62, 0.3, 0, 4.2, -0.5, Color3.fromHex("#d6d0c2"))
		else
			boite(racine, "Barbe", 0.7, 0.34, 0.2, 0, 4.22, -0.55, Color3.fromHex("#2a1d15"))
		end
	end

	-- Ce qu'il porte : bâton ou lance dans la main droite, bouclier dans le dos, fourreau au côté.
	if d.objet == "baton" then
		colonne(racine, "Baton", 0.11, 6.4, 1.5, 2.8, -0.35, BOIS, Enum.Material.Wood)
	elseif d.objet == "lance" then
		colonne(racine, "Hampe", 0.09, 8.4, 1.5, 3.3, -0.35, BOIS, Enum.Material.Wood)
		dome(racine, "Fer", 0.2, 2.4, 1.5, 7.9, -0.35, METAL, Enum.Material.Metal)
	elseif d.objet == "bouclier" then
		morceau(racine, "Bouclier", Enum.PartType.Cylinder, Vector3.new(0.18, 2, 2), CFrame.new(0, 3.1, 0.78) * FACE_AVANT, Color3.fromHex("#6b4a2c"), Enum.Material.Wood)
		morceau(racine, "Umbo", Enum.PartType.Cylinder, Vector3.new(0.22, 0.56, 0.56), CFrame.new(0, 3.1, 0.86) * FACE_AVANT, METAL, Enum.Material.Metal)
	elseif d.objet == "fourreau" then
		local axe = CFrame.new(-1.15, 2.4, 0.1) * CFrame.Angles(0.5, 0, 0)
		morceau(racine, "Fourreau", Enum.PartType.Block, Vector3.new(0.26, 0.26, 2.9), axe * CFrame.new(0, 0, 0.9), CUIR)
		morceau(racine, "Garde", Enum.PartType.Block, Vector3.new(0.8, 0.14, 0.16), axe * CFrame.new(0, 0, -0.62), METAL, Enum.Material.Metal)
		morceau(racine, "Poignee", Enum.PartType.Block, Vector3.new(0.2, 0.2, 0.8), axe * CFrame.new(0, 0, -1.1), Color3.fromHex("#5a3a22"))
	end

	-- L'invite « Parler » : le client y écrit le texte dans sa langue.
	if table.find(Recit.PARLER, id) then
		local point = Instance.new("Attachment")
		point.Name = "Parole"
		point.Position = Vector3.new(0, 3.2, 0)
		point.Parent = racine
		local invite = Instance.new("ProximityPrompt")
		invite.Name = "Parler"
		invite.ActionText = ""
		invite.ObjectText = ""
		invite.KeyboardKeyCode = Enum.KeyCode.E
		invite.GamepadKeyCode = Enum.KeyCode.ButtonX
		invite.HoldDuration = 0
		invite.MaxActivationDistance = Recit.RAYON_PAROLE
		invite.RequiresLineOfSight = false
		invite.Enabled = false
		invite.Parent = point
	end

	for _, piece in modele:GetChildren() do
		if piece:IsA("BasePart") and CORPS[piece.Name] then
			piece.CanCollide = true
			piece.CanQuery = true
		end
	end
	modele.Parent = dossier
	return modele
end

local function racineDe(id: string): BasePart?
	local m = modeles[id]
	return if m then m.PrimaryPart else nil
end

local function poser(id: string, x: number, z: number, cap: number)
	local r = racineDe(id)
	if r then
		r.CFrame = CFrame.new(x, 0, z) * CFrame.Angles(0, cap, 0)
	end
end

function Personnages.construire()
	dossier = Instance.new("Folder")
	dossier.Name = "IsnadPersonnages"
	dossier.Parent = workspace
	for id in Recit.PERSONNAGES do
		modeles[id] = construire(id)
	end
	Personnages.auCamp()
end

-- Chacun à sa place au camp, tourné vers ce qu'il regarde.
function Personnages.auCamp()
	for id, c in Recit.CAMP do
		jetons[id] = (jetons[id] or 0) + 1
		poser(id, c.x, c.z, Recit.cap(c.x, c.z, c.vers))
	end
end

-- Marcher au pas, d'un point à l'autre ; puis(), une fois arrivé. Un nouvel ordre annule l'ancien.
function Personnages.allerA(id: string, points: { { x: number, z: number } }, puis: (() -> ())?)
	local r = racineDe(id)
	if not r then
		return
	end
	jetons[id] = (jetons[id] or 0) + 1
	local jeton = jetons[id]
	task.spawn(function()
		for _, q in points do
			if jetons[id] ~= jeton then
				return
			end
			local depart = r.Position
			local but = Vector3.new(q.x, 0, q.z)
			local distance = Vector3.new(but.X - depart.X, 0, but.Z - depart.Z).Magnitude
			if distance > 0.05 then
				local cap = math.atan2(-(but.X - depart.X), -(but.Z - depart.Z))
				r.CFrame = CFrame.new(depart) * CFrame.Angles(0, cap, 0)
				local pas = TweenService:Create(r, TweenInfo.new(distance / Recit.VITESSE_TETE, Enum.EasingStyle.Linear), {
					CFrame = CFrame.new(but) * CFrame.Angles(0, cap, 0),
				})
				pas:Play()
				pas.Completed:Wait()
			end
		end
		if jetons[id] == jeton and puis then
			puis()
		end
	end)
end

-- Après le conseil : la tête de la colonne se rend à la lisière et regarde la nuit (cap 0 : -Z).
function Personnages.aLaLisiere()
	for _, id in Personnages.TETE do
		local q = Recit.LISIERE.places[id]
		if q then
			Personnages.allerA(id, { q }, function()
				poser(id, q.x, q.z, 0)
			end)
		end
	end
end

-- Au départ : la tête de la colonne passe à gauche de la ligne, puis attend au-delà de la lumière
-- (Recit.HALTE), tournée vers la colonne. Chacun marche un peu décalé, pour ne pas se marcher dessus.
function Personnages.partirTete()
	for i, id in Personnages.TETE do
		task.delay((i - 1) * 0.35, function()
			local points = {}
			for _, q in Recit.CHEMIN_TETE do
				table.insert(points, { x = q.x + (i - 2.5) * 2.2, z = q.z + (i - 1) * 3 })
			end
			local halte = Recit.HALTE[id]
			if halte then
				table.insert(points, halte)
			end
			Personnages.allerA(id, points, function()
				if halte then
					poser(id, halte.x, halte.z, VERS_LA_COLONNE)
				end
			end)
		end)
	end
end

-- Le Mirage dissipé : la tête de la colonne revient au-devant des témoins (Recit.RETOUR).
function Personnages.retrouver()
	for _, id in Personnages.TETE do
		local q = Recit.RETOUR[id]
		if q then
			Personnages.allerA(id, { q }, function()
				poser(id, q.x, q.z, VERS_LA_COLONNE)
			end)
		end
	end
end

-- Les invites « Parler » ne servent qu'au camp et à la lisière.
function Personnages.invites(actives: boolean)
	for _, m in modeles do
		local invite = m:FindFirstChild("Parler", true)
		if invite and invite:IsA("ProximityPrompt") then
			invite.Enabled = actives
		end
	end
end

-- La racine de Râfi', pour vérifier qu'un joueur lui parle vraiment.
function Personnages.position(id: string): Vector3?
	local r = racineDe(id)
	return if r and modeles[id].Parent == dossier then r.Position else nil
end

return Personnages
