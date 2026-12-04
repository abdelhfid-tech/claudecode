-- Le décor de la première minute, construit par le code : la place Roblox peut rester vide.
-- Le camp est au sud, la lumière au nord, à environ 100 studs. Les joueurs apparaissent face à elle.
--
--      z = -105  ─────────── limite ───────────
--      z =  -88            ✦ la lumière
--      z =  -72     ○   ○   ○   ○   les murmures (un par témoin, 12 studs entre eux)
--      z =  -60          · point de rencontre ·
--      z =   14          [ apparition ]   🔥 feu
--      z = 4…32      ▲ tentes ▲   (le camp en détail : Decor.luau, d'après le plan Camp.luau)
--      z =   40  ─────────── limite ───────────
--               x = -40                  x = 40
--
-- Au-delà des limites : les tentes et les feux du reste de l'armée, et au nord, derrière la lumière,
-- une file de chameaux qui passe lentement (src/client/Horizon.luau).

local Lighting = game:GetService("Lighting")
local TweenService = game:GetService("TweenService")
local Debris = game:GetService("Debris")

local Decor = require(script.Parent:WaitForChild("Decor"))

local Monde = {}

Monde.APPARITION = CFrame.new(0, 0.5, 14) -- regarde vers -Z, c'est-à-dire vers la lumière
Monde.POINT_RENCONTRE = Vector3.new(0, 0, -60)
Monde.LUMIERE = Vector3.new(0, 0, -88)

local SABLE_NUIT = Color3.fromRGB(168, 142, 104)
local BOIS = Color3.fromRGB(92, 64, 42)
local FLAMME = Color3.fromRGB(255, 176, 84)

local decor: Folder
local chimeres: Folder

local DUNES = {
	{ centre = Vector3.new(-62, -14, 10), rayon = 24 },
	{ centre = Vector3.new(58, -16, -10), rayon = 26 },
	{ centre = Vector3.new(-55, -15, -55), rayon = 25 },
	{ centre = Vector3.new(66, -13, -70), rayon = 24 },
	-- Assez loin au nord pour que la caravane de l'horizon (z = -114) passe devant elles.
	{ centre = Vector3.new(-30, -20, -140), rayon = 28 },
	{ centre = Vector3.new(30, -19, -145), rayon = 27 },
	{ centre = Vector3.new(0, -18, 70), rayon = 26 },
}

local function piece(
	nom: string,
	taille: Vector3,
	cadre: CFrame,
	couleur: Color3,
	materiau: Enum.Material,
	parent: Instance
): Part
	local p = Instance.new("Part")
	p.Name = nom
	p.Anchored = true
	p.Size = taille
	p.CFrame = cadre
	p.Color = couleur
	p.Material = materiau
	p.TopSurface = Enum.SurfaceType.Smooth
	p.BottomSurface = Enum.SurfaceType.Smooth
	p.Parent = parent
	return p
end

-- Le gabarit « Baseplate » de Studio apporte un sol gris et un point d'apparition : on les retire.
local function nettoyerGabarit()
	local base = workspace:FindFirstChild("Baseplate")
	if base then
		base:Destroy()
	end
	for _, objet in workspace:GetDescendants() do
		if objet:IsA("SpawnLocation") and objet.Name ~= "ApparitionCaravane" then
			objet:Destroy()
		end
	end
end

local function eclairage()
	Lighting.ClockTime = 0.3
	Lighting.Brightness = 1
	Lighting.Ambient = Color3.fromRGB(35, 38, 60)
	Lighting.OutdoorAmbient = Color3.fromRGB(70, 75, 110)
	Lighting.EnvironmentDiffuseScale = 0.25
	Lighting.EnvironmentSpecularScale = 0.2
	Lighting.GlobalShadows = true

	local atmosphere = Lighting:FindFirstChildOfClass("Atmosphere") or Instance.new("Atmosphere")
	atmosphere.Density = 0.32
	atmosphere.Offset = 0.15
	atmosphere.Color = Color3.fromRGB(80, 85, 120)
	atmosphere.Decay = Color3.fromRGB(25, 25, 45)
	atmosphere.Glare = 0
	atmosphere.Haze = 1.5
	atmosphere.Parent = Lighting

	workspace.GlobalWind = Vector3.new(6, 0, 3)

	-- Un ciel plein d'étoiles, avec la lune.
	local ciel = Lighting:FindFirstChildOfClass("Sky") or Instance.new("Sky")
	ciel.StarCount = 5000
	ciel.CelestialBodiesShown = true
	ciel.MoonAngularSize = 13
	ciel.Parent = Lighting
end

local function sol()
	local terrain = workspace.Terrain
	terrain:FillBlock(CFrame.new(0, -6, -30), Vector3.new(400, 12, 400), Enum.Material.Sand)
	for _, dune in DUNES do
		terrain:FillBall(dune.centre, dune.rayon, Enum.Material.Sand)
	end
	terrain:SetMaterialColor(Enum.Material.Sand, SABLE_NUIT)
end

local function feu(position: Vector3)
	for _, angle in { 35, -35 } do
		local buche = piece(
			"Buche",
			Vector3.new(4, 0.6, 0.6),
			CFrame.new(position + Vector3.new(0, 0.3, 0)) * CFrame.Angles(0, math.rad(angle), 0),
			BOIS,
			Enum.Material.Wood,
			decor
		)
		buche.Shape = Enum.PartType.Cylinder
	end

	local foyer = piece("Foyer", Vector3.new(1, 1, 1), CFrame.new(position + Vector3.new(0, 0.9, 0)), BOIS, Enum.Material.Wood, decor)
	foyer.Transparency = 1
	foyer.CanCollide = false
	foyer.CanQuery = false

	local flamme = Instance.new("Fire")
	flamme.Size = 4
	flamme.Heat = 8
	flamme.Color = Color3.fromRGB(255, 140, 50)
	flamme.SecondaryColor = Color3.fromRGB(255, 60, 20)
	flamme.Parent = foyer

	local lueur = Instance.new("PointLight")
	lueur.Color = Color3.fromRGB(255, 150, 70)
	lueur.Range = 26
	lueur.Brightness = 2.5
	lueur.Shadows = true
	lueur.Parent = foyer

	-- Des étincelles qui montent et que le vent emporte.
	local etincelles = Instance.new("ParticleEmitter")
	etincelles.Name = "Etincelles"
	etincelles.Rate = 10
	etincelles.Lifetime = NumberRange.new(1, 2.2)
	etincelles.Speed = NumberRange.new(3, 6)
	etincelles.SpreadAngle = Vector2.new(18, 18)
	etincelles.EmissionDirection = Enum.NormalId.Top
	etincelles.Acceleration = Vector3.new(1.5, -0.5, 0.8)
	etincelles.Size = NumberSequence.new({
		NumberSequenceKeypoint.new(0, 0.14),
		NumberSequenceKeypoint.new(1, 0.04),
	})
	etincelles.Transparency = NumberSequence.new({
		NumberSequenceKeypoint.new(0, 0),
		NumberSequenceKeypoint.new(1, 1),
	})
	etincelles.Color = ColorSequence.new(Color3.fromRGB(255, 190, 90), Color3.fromRGB(255, 90, 30))
	etincelles.LightEmission = 1
	etincelles.Parent = foyer
end

-- La lumière vers laquelle marche la colonne, avec une colonne de clarté visible depuis le camp.
local function balise(position: Vector3)
	piece("Hampe", Vector3.new(0.6, 9, 0.6), CFrame.new(position + Vector3.new(0, 4.5, 0)), BOIS, Enum.Material.Wood, decor)

	local lanterne = piece("Lanterne", Vector3.new(1.6, 2, 1.6), CFrame.new(position + Vector3.new(0, 10, 0)), FLAMME, Enum.Material.Neon, decor)
	lanterne.CanCollide = false

	local halo = Instance.new("PointLight")
	halo.Color = FLAMME
	halo.Range = 40
	halo.Brightness = 3
	halo.Parent = lanterne

	local clarte = piece("Clarte", Vector3.new(1.2, 80, 1.2), CFrame.new(position + Vector3.new(0, 50, 0)), FLAMME, Enum.Material.Neon, decor)
	clarte.Transparency = 0.88
	clarte.CanCollide = false
	clarte.CanQuery = false
	clarte.CastShadow = false
end

-- Murs invisibles : on ne se perd pas dans le désert pendant l'essai.
local function limites()
	local function mur(taille: Vector3, position: Vector3)
		local m = piece("Limite", taille, CFrame.new(position), SABLE_NUIT, Enum.Material.SmoothPlastic, decor)
		m.Transparency = 1
		m.CastShadow = false
		m.CanQuery = false
	end
	mur(Vector3.new(2, 60, 150), Vector3.new(-40, 30, -32.5))
	mur(Vector3.new(2, 60, 150), Vector3.new(40, 30, -32.5))
	mur(Vector3.new(82, 60, 2), Vector3.new(0, 30, -105))
	mur(Vector3.new(82, 60, 2), Vector3.new(0, 30, 40))
end

local function apparition()
	local point = Instance.new("SpawnLocation")
	point.Name = "ApparitionCaravane"
	point.Anchored = true
	point.Neutral = true
	point.Duration = 0 -- pas de champ de force
	point.Size = Vector3.new(12, 1, 12)
	point.CFrame = Monde.APPARITION
	point.Transparency = 1
	point.CanCollide = false
	point.CastShadow = false
	for _, enfant in point:GetChildren() do
		if enfant:IsA("Decal") then
			enfant:Destroy()
		end
	end
	point.Parent = decor
end

function Monde.construire()
	nettoyerGabarit()

	decor = Instance.new("Folder")
	decor.Name = "IsnadMonde"
	decor.Parent = workspace

	chimeres = Instance.new("Folder")
	chimeres.Name = "IsnadChimeres"
	chimeres.Parent = workspace

	eclairage()
	sol()
	Decor.construire(decor)
	feu(Vector3.new(9, 0, 8))
	balise(Monde.LUMIERE)
	limites()
	apparition()
end

-- Un murmure : une boule de clarté sans visage qui flotte et laisse filer du sable.
-- Ce n'est pas une personne : c'est ce que la soif fait dire au cœur.
function Monde.creerChimere(id: string, rang: number, total: number, teinte: number): BasePart
	-- 12 studs d'écart : à 8, les étiquettes des murmures se chevauchaient à l'écran.
	local x = (rang - (total + 1) / 2) * 12
	local depart = CFrame.new(x, 5, -72)
	local couleur = Color3.fromHSV(teinte / 360, 0.75, 1)

	local corps = Instance.new("Part")
	corps.Name = "Chimere_" .. id
	corps.Shape = Enum.PartType.Ball
	corps.Size = Vector3.new(3, 3, 3)
	corps.Material = Enum.Material.Neon
	corps.Color = couleur
	corps.Transparency = 0.15
	corps.Anchored = true
	corps.CanCollide = false
	corps.CastShadow = false
	corps.CFrame = depart
	corps:SetAttribute("Chimere", id)

	local lumiere = Instance.new("PointLight")
	lumiere.Color = couleur
	lumiere.Range = 14
	lumiere.Brightness = 2
	lumiere.Parent = corps

	local sable = Instance.new("ParticleEmitter")
	sable.Rate = 18
	sable.Lifetime = NumberRange.new(1.2, 2)
	sable.Speed = NumberRange.new(1, 3)
	sable.SpreadAngle = Vector2.new(180, 180)
	sable.Size = NumberSequence.new({
		NumberSequenceKeypoint.new(0, 1.5),
		NumberSequenceKeypoint.new(1, 3.5),
	})
	sable.Transparency = NumberSequence.new({
		NumberSequenceKeypoint.new(0, 0.6),
		NumberSequenceKeypoint.new(1, 1),
	})
	sable.Color = ColorSequence.new(couleur)
	sable.LightEmission = 0.6
	sable.Parent = corps

	corps.Parent = chimeres

	local flotter = TweenInfo.new(1.8, Enum.EasingStyle.Sine, Enum.EasingDirection.InOut, -1, true)
	TweenService:Create(corps, flotter, { CFrame = depart + Vector3.new(0, 1.5, 0) }):Play()
	return corps
end

-- Le murmure se défait : il gonfle, pâlit et disparaît.
function Monde.dissiper(corps: BasePart)
	for _, enfant in corps:GetChildren() do
		if enfant:IsA("ParticleEmitter") then
			enfant.Enabled = false
		elseif enfant:IsA("PointLight") then
			TweenService:Create(enfant, TweenInfo.new(1.2), { Brightness = 0 }):Play()
		end
	end
	TweenService:Create(corps, TweenInfo.new(1.2), { Transparency = 1, Size = corps.Size * 2.5 }):Play()
	Debris:AddItem(corps, 2)
end

function Monde.viderChimeres()
	if chimeres then
		chimeres:ClearAllChildren()
	end
end

return Monde
