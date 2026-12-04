-- Le camp de bédouins, la nuit, d'après le plan partagé (src/shared/Camp.luau) :
-- tentes noires en poil de chèvre ouvertes vers le feu, rideaux et tapis tissés (le tissage sadu,
-- rouge, noir et blanc cassé), chameaux couchés ou debout avec couverture, glands, sacoches et outre,
-- jarres d'eau, acacias, pierres et buissons secs, et plus loin les feux du reste de l'armée.
--
-- Tout est fait de pièces Roblox simples : aucune image à téléverser, aucun modèle de la boutique.
-- Rien d'anachronique : ni dôme, ni minaret, ni cafetière, ni lanterne ajourée. Aucune écriture,
-- aucun drapeau, personne dans le décor.

local ReplicatedStorage = game:GetService("ReplicatedStorage")

local Camp = require(ReplicatedStorage:WaitForChild("Isnad"):WaitForChild("Camp"))

local Decor = {}

local POIL_DE_CHEVRE = Color3.fromRGB(38, 31, 27)
local POIL_CLAIR = Color3.fromRGB(74, 61, 50)
local BOIS = Color3.fromRGB(92, 64, 42)
local BOIS_SEC = Color3.fromRGB(84, 66, 52)
local CORDE = Color3.fromRGB(176, 154, 118)
local TERRE_CUITE = Color3.fromRGB(166, 92, 58)
local CUIR = Color3.fromRGB(112, 72, 44)
local CUIVRE = Color3.fromRGB(176, 104, 62)
local PIERRE = Color3.fromRGB(112, 98, 84)
local FEUILLAGE = Color3.fromRGB(72, 82, 50)
local BROUSSAILLE = Color3.fromRGB(104, 100, 72)
local SABLE_CLAIR = Color3.fromRGB(214, 194, 152)

-- Le tissage sadu.
local ROUGE = Color3.fromRGB(150, 30, 32)
local NOIR = Color3.fromRGB(28, 24, 24)
local CREME = Color3.fromRGB(226, 212, 182)
local OCRE = Color3.fromRGB(196, 128, 44)
local INDIGO = Color3.fromRGB(44, 50, 98)
local VERT = Color3.fromRGB(46, 96, 72)

local MOTIFS = {
	{ fond = ROUGE, bord = NOIR, filet = CREME, losanges = { CREME, NOIR } },
	{ fond = INDIGO, bord = ROUGE, filet = CREME, losanges = { OCRE, CREME } },
	{ fond = OCRE, bord = NOIR, filet = ROUGE, losanges = { NOIR, CREME } },
}
local GLANDS = { ROUGE, OCRE, INDIGO, VERT, CREME }
local ROBES = { Color3.fromRGB(176, 136, 92), Color3.fromRGB(198, 168, 122), Color3.fromRGB(128, 94, 64) }

local TISSU = Enum.Material.Fabric

---------------------------------------------------------------------------
-- Petits outils
---------------------------------------------------------------------------

local function piece(nom: string, taille: Vector3, cadre: CFrame, couleur: Color3, materiau: Enum.Material, parent: Instance): Part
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

-- Décor qu'on traverse sans s'y accrocher : cordes, glands, tapis, feuillage.
local function leger(p: BasePart, sansOmbre: boolean?): BasePart
	p.CanCollide = false
	p.CanQuery = false
	p.CanTouch = false
	if sansOmbre then
		p.CastShadow = false
	end
	return p
end

-- Une pièce arrondie (corps, bosse, jarre, coussin) : une sphère étirée à la taille de la pièce.
local function ovale(nom: string, taille: Vector3, cadre: CFrame, couleur: Color3, materiau: Enum.Material, parent: Instance): Part
	local p = piece(nom, taille, cadre, couleur, materiau, parent)
	local forme = Instance.new("SpecialMesh")
	forme.MeshType = Enum.MeshType.Sphere
	forme.Parent = p
	return p
end

-- Un cylindre debout (poteau, col de jarre, marmite).
local function debout(nom: string, pied: Vector3, hauteur: number, diametre: number, couleur: Color3, materiau: Enum.Material, parent: Instance): Part
	local p = piece(
		nom,
		Vector3.new(hauteur, diametre, diametre),
		CFrame.new(pied + Vector3.new(0, hauteur / 2, 0)) * CFrame.Angles(0, 0, math.rad(90)),
		couleur,
		materiau,
		parent
	)
	p.Shape = Enum.PartType.Cylinder
	return p
end

local function orienter(a: Vector3, b: Vector3): CFrame
	local direction = b - a
	local haut = if math.abs(direction.Unit.Y) > 0.98 then Vector3.zAxis else Vector3.yAxis
	return CFrame.lookAt((a + b) / 2, b, haut)
end

-- Une barre de a à b : corde, branche, patte, cou.
local function barre(nom: string, a: Vector3, b: Vector3, epaisseur: number, couleur: Color3, materiau: Enum.Material, parent: Instance): Part
	return piece(nom, Vector3.new(epaisseur, epaisseur, (b - a).Magnitude), orienter(a, b), couleur, materiau, parent)
end

-- Un pan (toit, couverture de selle) de a à b, large de « largeur » à l'horizontale.
local function pan(nom: string, a: Vector3, b: Vector3, largeur: number, epaisseur: number, couleur: Color3, parent: Instance): Part
	return piece(nom, Vector3.new(largeur, epaisseur, (b - a).Magnitude), orienter(a, b), couleur, TISSU, parent)
end

---------------------------------------------------------------------------
-- Tissages
---------------------------------------------------------------------------

-- Un tapis à plat : fond, bordures, filets et une rangée de losanges. base : son centre au sol ;
-- la longueur suit l'axe X de base.
local function tapis(base: CFrame, longueur: number, largeur: number, numero: number, parent: Instance)
	local m = MOTIFS[((numero - 1) % #MOTIFS) + 1]
	local function bande(z: number, profondeur: number, couleur: Color3, y: number)
		leger(piece("Tapis", Vector3.new(longueur, 0.05, profondeur), base * CFrame.new(0, y, z), couleur, TISSU, parent), true)
	end
	bande(0, largeur, m.fond, 0.08)
	for _, cote in { -1, 1 } do
		bande(cote * (largeur / 2 - 0.35), 0.4, m.bord, 0.11)
		bande(cote * (largeur / 2 - 0.85), 0.14, m.filet, 0.11)
	end
	local n = math.max(2, math.floor(longueur / 1.3))
	local taille = math.min(0.75, largeur * 0.22)
	for i = 1, n do
		local x = (i - (n + 1) / 2) * (longueur - 1) / n
		leger(
			piece(
				"Losange",
				Vector3.new(taille, 0.05, taille),
				base * CFrame.new(x, 0.13, 0) * CFrame.Angles(0, math.rad(45), 0),
				m.losanges[(i % 2) + 1],
				TISSU,
				parent
			),
			true
		)
	end
end

-- Un rideau tissé debout (le plan YZ de base) : bandes et losanges sur fond rouge.
local function rideau(base: CFrame, longueur: number, hauteur: number, parent: Instance)
	piece("Rideau", Vector3.new(0.15, hauteur, longueur), base * CFrame.new(0, hauteur / 2, 0), ROUGE, TISSU, parent)
	for i, y in { 0.6, 1.3, hauteur - 1.1, hauteur - 0.45 } do
		local couleur = if i % 2 == 1 then NOIR else CREME
		leger(piece("Bande", Vector3.new(0.21, 0.28, longueur), base * CFrame.new(0, y, 0), couleur, TISSU, parent), true)
	end
	local n = math.floor(longueur / 1.25)
	for i = 1, n do
		local z = (i - (n + 1) / 2) * (longueur - 0.8) / n
		leger(
			piece(
				"Losange",
				Vector3.new(0.23, 0.6, 0.6),
				base * CFrame.new(0, hauteur / 2, z) * CFrame.Angles(math.rad(45), 0, 0),
				if i % 2 == 1 then CREME else OCRE,
				TISSU,
				parent
			),
			true
		)
	end
end

---------------------------------------------------------------------------
-- Tentes
---------------------------------------------------------------------------

-- Une tente en poil de chèvre, ouverte à l'avant (vers -Z de base). complete : avec l'intérieur
-- (rideau, tapis, coussins) et la lampe ; les tentes lointaines n'ont que la silhouette.
local function tente(base: CFrame, complete: boolean, parent: Instance)
	local T = Camp.TENTE
	local L, P = T.largeur, T.profondeur
	local avant, arriere = -P / 2, P / 2
	local function pt(x: number, y: number, z: number): Vector3
		return base * Vector3.new(x, y, z)
	end

	local modele = Instance.new("Model")
	modele.Name = "Tente"
	modele.Parent = parent

	-- Le toit : deux pans qui se rejoignent au faîte, avec les lés cousus un peu plus clairs.
	for _, bord in { { T.avant, avant }, { T.arriere, arriere } } do
		local toit = pan("Toit", pt(0, T.faite, 0), pt(0, bord[1], bord[2]), L, 0.2, POIL_DE_CHEVRE, modele)
		for _, f in { -0.25, 0.15 } do
			leger(piece("Le", Vector3.new(L + 0.05, 0.05, 0.3), toit.CFrame * CFrame.new(0, 0.12, f * toit.Size.Z), POIL_CLAIR, TISSU, modele), true)
		end
	end

	-- Le fond et la moitié arrière des côtés ; l'avant reste ouvert. Le rabat est roulé.
	piece("Fond", Vector3.new(L, T.arriere, 0.2), base * CFrame.new(0, T.arriere / 2, arriere), POIL_DE_CHEVRE, TISSU, modele)
	for _, cote in { -1, 1 } do
		piece("Cote", Vector3.new(0.2, T.arriere, P / 2), base * CFrame.new(cote * L / 2, T.arriere / 2, arriere / 2), POIL_DE_CHEVRE, TISSU, modele)
	end
	local rabat = piece("Rabat", Vector3.new(L, 0.55, 0.55), base * CFrame.new(0, T.avant - 0.3, avant - 0.15), POIL_CLAIR, TISSU, modele)
	rabat.Shape = Enum.PartType.Cylinder
	leger(rabat)

	-- Poteaux, cordes et piquets.
	for _, x in { -L / 3, 0, L / 3 } do
		debout("Poteau", pt(x, 0, 0), T.faite, 0.35, BOIS, Enum.Material.Wood, modele)
	end
	local devant = { -L / 2 + 0.5, -L / 6, L / 6, L / 2 - 0.5 }
	for _, x in devant do
		debout("Poteau", pt(x, 0, avant), T.avant, 0.3, BOIS, Enum.Material.Wood, modele)
		local piquet = pt(x * 1.08, 0, avant - 4)
		leger(barre("Corde", pt(x, T.avant, avant), piquet + Vector3.new(0, 0.5, 0), 0.08, CORDE, TISSU, modele), true)
		debout("Piquet", piquet, 0.7, 0.22, BOIS, Enum.Material.Wood, modele)
	end
	for _, x in { -L / 3, L / 3 } do
		local piquet = pt(x * 1.08, 0, arriere + 3.5)
		leger(barre("Corde", pt(x, T.arriere, arriere), piquet + Vector3.new(0, 0.5, 0), 0.08, CORDE, TISSU, modele), true)
		debout("Piquet", piquet, 0.7, 0.22, BOIS, Enum.Material.Wood, modele)
	end
	for _, cote in { -1, 1 } do
		local piquet = pt(cote * (L / 2 + 4), 0, 0)
		leger(barre("Corde", pt(cote * L / 2, T.faite - 0.2, 0), piquet + Vector3.new(0, 0.5, 0), 0.08, CORDE, TISSU, modele), true)
		debout("Piquet", piquet, 0.7, 0.22, BOIS, Enum.Material.Wood, modele)
	end

	if not complete then
		return
	end

	-- Le rideau tissé qui partage la tente en deux, le tapis et les coussins contre le fond.
	rideau(base * CFrame.new(L / 6, 0, 0.5), P - 1, 4, modele)
	tapis(base * CFrame.new(-L / 6 - 0.5, 0, 0.4), L / 2 + 0.5, P - 2.6, 1, modele)
	for i, couleur in { ROUGE, INDIGO, OCRE } do
		leger(ovale("Coussin", Vector3.new(2.2, 1, 1.1), base * CFrame.new(-L / 2 + 1.2 + i * 2.6, 0.6, arriere - 0.9), couleur, TISSU, modele))
	end

	-- Une lampe à huile en terre suspendue à l'entrée : une petite flamme, une lueur chaude.
	local accroche = pt(0, T.avant - 0.55, avant + 0.4)
	local lampe = pt(0, T.avant - 1.6, avant + 0.4)
	leger(barre("Cordon", accroche, lampe + Vector3.new(0, 0.2, 0), 0.06, CORDE, TISSU, modele), true)
	leger(ovale("Lampe", Vector3.new(0.6, 0.4, 0.95), CFrame.new(lampe), TERRE_CUITE, Enum.Material.SmoothPlastic, modele))
	local flamme = leger(piece("Flamme", Vector3.new(0.22, 0.32, 0.22), CFrame.new(lampe + base.LookVector * 0.45 + Vector3.new(0, 0.28, 0)), Color3.fromRGB(255, 190, 110), Enum.Material.Neon, modele), true)
	local lueur = Instance.new("PointLight")
	lueur.Color = Color3.fromRGB(255, 168, 88)
	lueur.Range = 13
	lueur.Brightness = 1.4
	lueur.Parent = flamme
end

---------------------------------------------------------------------------
-- Chameaux
---------------------------------------------------------------------------

type Chameau = { x: number, z: number, cap: number, couche: boolean, robe: number }

local function chameau(c: Chameau, parent: Instance)
	local base = CFrame.new(c.x, 0, c.z) * CFrame.Angles(0, c.cap, 0)
	local robe = ROBES[c.robe] or ROBES[1]
	local motif = MOTIFS[(c.robe % #MOTIFS) + 1]
	local d = if c.couche then -2.6 else 0 -- un chameau couché a le corps 2,6 studs plus bas
	local t = d * 0.7 -- la tête descend moins que le corps
	local modele = Instance.new("Model")
	modele.Name = "Chameau"
	modele.Parent = parent

	local function pt(x: number, y: number, z: number): Vector3
		return base * Vector3.new(x, y, z)
	end
	local function o(nom: string, taille: Vector3, x: number, y: number, z: number, couleur: Color3): Part
		return ovale(nom, taille, base * CFrame.new(x, y, z), couleur, TISSU, modele)
	end

	o("Corps", Vector3.new(2.6, 2.6, 5.4), 0, 4.6 + d, 0.2, robe)
	o("Bosse", Vector3.new(2, 1.9, 2.6), 0, 5.9 + d, 0.4, robe)
	barre("Cou", pt(0, 4.9 + d, -2.3), pt(0, 6.6 + t, -3.7), 1, robe, TISSU, modele)
	o("Tete", Vector3.new(0.95, 0.95, 1.5), 0, 6.95 + t, -4.15, robe)
	o("Museau", Vector3.new(0.75, 0.7, 0.9), 0, 6.75 + t, -4.85, robe)
	for _, cote in { -1, 1 } do
		piece("Oreille", Vector3.new(0.15, 0.35, 0.15), base * CFrame.new(cote * 0.35, 7.5 + t, -3.95), robe, TISSU, modele)
	end
	leger(barre("Queue", pt(0, 4.9 + d, 2.85), pt(0, 3.4 + d, 3.15), 0.25, robe, TISSU, modele), true)

	if c.couche then
		for _, cote in { -1, 1 } do
			for _, z in { -1.6, 1.8 } do
				o("Genou", Vector3.new(0.75, 0.7, 1.9), cote * 1.05, 0.4, z, robe)
			end
		end
	else
		for _, cote in { -1, 1 } do
			for _, z in { -1.8, 2 } do
				barre("Cuisse", pt(cote * 0.75, 4.2, z), pt(cote * 0.75, 2.1, z + 0.12), 0.55, robe, TISSU, modele)
				barre("Patte", pt(cote * 0.75, 2.1, z + 0.12), pt(cote * 0.75, 0.2, z), 0.4, robe, TISSU, modele)
				o("Pied", Vector3.new(0.6, 0.3, 0.8), cote * 0.75, 0.15, z - 0.1, robe)
			end
		end
	end

	-- La selle : une couverture tissée sur la bosse, bordée, avec des glands de couleur ;
	-- deux sacoches tissées et, d'un côté, une outre en peau.
	for _, cote in { -1, 1 } do
		local couverture = pan("Couverture", pt(0, 6.8 + d, 0.4), pt(cote * 1.55, 4.7 + d, 0.4), 2.8, 0.12, motif.fond, modele)
		local bas = -couverture.Size.Z / 2
		leger(piece("Bordure", Vector3.new(2.85, 0.15, 0.4), couverture.CFrame * CFrame.new(0, 0.02, bas + 0.25), motif.bord, TISSU, modele), true)
		leger(piece("Filet", Vector3.new(2.85, 0.15, 0.18), couverture.CFrame * CFrame.new(0, 0.02, 0), motif.filet, TISSU, modele), true)
		for i, w in { -1.2, 0, 1.2 } do
			local accroche = couverture.CFrame * Vector3.new(w, 0, bas)
			local couleur = GLANDS[((i + c.robe + (cote + 1)) % #GLANDS) + 1]
			leger(barre("Gland", accroche, accroche - Vector3.new(0, 0.85, 0), 0.12, couleur, TISSU, modele), true)
			leger(ovale("Pompon", Vector3.new(0.35, 0.35, 0.35), CFrame.new(accroche - Vector3.new(0, 0.95, 0)), couleur, TISSU, modele), true)
		end

		piece("Sacoche", Vector3.new(0.6, 1.5, 1.7), base * CFrame.new(cote * 1.75, 3.9 + d, 1.9), motif.fond, TISSU, modele)
		leger(piece("Rayure", Vector3.new(0.66, 0.25, 1.75), base * CFrame.new(cote * 1.75, 4.2 + d, 1.9), motif.filet, TISSU, modele), true)
	end
	ovale("Outre", Vector3.new(0.6, 0.9, 1.5), base * CFrame.new(1.65, 3.8 + d, -1), CUIR, TISSU, modele)

	-- La longe qui pend du licol jusqu'au sable.
	leger(barre("Longe", pt(0, 6.6 + t, -4.9), pt(0.5, 0.1, -6.2), 0.08, CORDE, TISSU, modele), true)
end

---------------------------------------------------------------------------
-- Eau, arbres, pierres
---------------------------------------------------------------------------

local function reserveDEau(x: number, z: number, parent: Instance)
	local modele = Instance.new("Model")
	modele.Name = "Eau"
	modele.Parent = parent
	for _, j in { { 0, 0, 1 }, { 1.4, 0.6, 0.85 }, { -1, 1.1, 0.9 } } do
		local s = j[3]
		local hauteur = 1.9 * s
		local pied = Vector3.new(x + j[1], 0, z + j[2])
		ovale("Jarre", Vector3.new(1.4 * s, hauteur, 1.4 * s), CFrame.new(pied + Vector3.new(0, hauteur / 2, 0)), TERRE_CUITE, Enum.Material.SmoothPlastic, modele)
		debout("Col", pied + Vector3.new(0, hauteur - 0.15, 0), 0.5, 0.6 * s, TERRE_CUITE, Enum.Material.SmoothPlastic, modele)
	end
	for _, o in { { 0.6, -1.5, 0.4 }, { -1, -1.2, -0.5 } } do
		ovale("Outre", Vector3.new(0.9, 0.6, 1.6), CFrame.new(x + o[1], 0.3, z + o[2]) * CFrame.Angles(0, o[3], 0), CUIR, TISSU, modele)
	end
	debout("Bol", Vector3.new(x + 2.2, 0, z - 0.2), 0.3, 1, CUIVRE, Enum.Material.Metal, modele)
end

local function acacia(x: number, z: number, s: number, parent: Instance)
	local modele = Instance.new("Model")
	modele.Name = "Acacia"
	modele.Parent = parent
	local base = CFrame.new(x, 0, z)
	local fourche = base * Vector3.new(0.4 * s, 3.2 * s, 0.2 * s)
	barre("Tronc", base * Vector3.new(0, -0.3, 0), fourche, 0.8 * s, BOIS_SEC, Enum.Material.Wood, modele)
	for _, b in { { -2.4, 6.6, 0.8 }, { 2.6, 6.9, -0.6 }, { 0.2, 7.2, 1.8 } } do
		leger(barre("Branche", fourche, base * Vector3.new(b[1] * s, b[2] * s, b[3] * s), 0.45 * s, BOIS_SEC, Enum.Material.Wood, modele))
	end
	for _, f in { { -1.6, 7, 0.6, 7.5, 1.2, 6.5 }, { 2.2, 7.4, -0.4, 6.5, 1.1, 6 }, { 0.3, 7.9, 1.2, 5, 1, 5 } } do
		leger(ovale("Feuillage", Vector3.new(f[4] * s, f[5] * s, f[6] * s), base * CFrame.new(f[1] * s, f[2] * s, f[3] * s), FEUILLAGE, Enum.Material.Grass, modele))
	end
end

local function pierre(p: { x: number, z: number, r: number, cap: number }, parent: Instance)
	local teinte = 0.85 + (p.cap % 1) * 0.3
	piece(
		"Pierre",
		Vector3.new(p.r * 1.8, p.r * 1.1, p.r * 1.5),
		CFrame.new(p.x, p.r * 0.3, p.z) * CFrame.Angles(0.15, p.cap, 0.1),
		Color3.new(PIERRE.R * teinte, PIERRE.G * teinte, PIERRE.B * teinte),
		Enum.Material.Rock,
		parent
	)
end

local function buisson(b: { x: number, z: number, r: number }, parent: Instance)
	for i, o in { { 0, 0, 1 }, { 0.6, 0.4, 0.7 }, { -0.5, 0.5, 0.6 } } do
		local r = b.r * o[3]
		leger(ovale("Buisson", Vector3.new(r * 2, r * 1.2, r * 2), CFrame.new(b.x + o[1] * b.r, r * 0.45 + i * 0.05, b.z + o[2] * b.r), BROUSSAILLE, Enum.Material.Grass, parent), true)
	end
end

---------------------------------------------------------------------------
-- Autour du feu
---------------------------------------------------------------------------

local function autourDuFeu(parent: Instance)
	local feu = Vector3.new(Camp.FEU.x, 0, Camp.FEU.z)

	-- Un cercle de pierres.
	for i = 1, 9 do
		local a = i / 9 * math.pi * 2
		pierre({ x = feu.X + math.cos(a) * 1.9, z = feu.Z + math.sin(a) * 1.9, r = 0.45, cap = a }, parent)
	end

	-- Une marmite de cuivre posée sur trois pierres.
	local marmite = feu + Vector3.new(-2.6, 0, -1.6)
	for i = 1, 3 do
		local a = i / 3 * math.pi * 2
		pierre({ x = marmite.X + math.cos(a) * 0.6, z = marmite.Z + math.sin(a) * 0.6, r = 0.35, cap = a }, parent)
	end
	debout("Marmite", marmite + Vector3.new(0, 0.45, 0), 1.1, 1.5, CUIVRE, Enum.Material.Metal, parent)

	-- Des tapis tournés vers le feu, chacun avec deux coussins.
	for _, t in Camp.TAPIS_DU_FEU do
		local p = Camp.positionTapis(t)
		local base = CFrame.lookAt(Vector3.new(p.x, 0, p.z), feu)
		tapis(base, 6, 3.4, t.motif, parent)
		for i, x in { -1.6, 1.6 } do
			local couleur = if i == 1 then ROUGE else INDIGO
			leger(ovale("Coussin", Vector3.new(1.6, 0.8, 1), base * CFrame.new(x, 0.5, 1.2), couleur, TISSU, parent))
		end
	end
end

---------------------------------------------------------------------------
-- Le sable que le vent fait courir au ras du sol
---------------------------------------------------------------------------

local function sableQuiCourt(parent: Instance)
	local l = Camp.LIMITES
	local nappe = piece(
		"VentDeSable",
		Vector3.new(l.xMax - l.xMin, 0.2, l.zMax - l.zMin),
		CFrame.new((l.xMin + l.xMax) / 2, 0.7, (l.zMin + l.zMax) / 2),
		SABLE_CLAIR,
		Enum.Material.SmoothPlastic,
		parent
	)
	nappe.Transparency = 1
	leger(nappe, true)

	local grains = Instance.new("ParticleEmitter")
	grains.Texture = "rbxasset://textures/particles/smoke_main.dds"
	grains.Rate = 60
	grains.Lifetime = NumberRange.new(3, 5)
	grains.Speed = NumberRange.new(0.3, 0.8)
	grains.EmissionDirection = Enum.NormalId.Top
	grains.SpreadAngle = Vector2.new(15, 15)
	grains.Drag = 1.5
	grains.WindAffectsDrag = true -- le vent de workspace.GlobalWind les pousse
	grains.Size = NumberSequence.new({
		NumberSequenceKeypoint.new(0, 0.4),
		NumberSequenceKeypoint.new(1, 1.4),
	})
	grains.Transparency = NumberSequence.new({
		NumberSequenceKeypoint.new(0, 1),
		NumberSequenceKeypoint.new(0.3, 0.75),
		NumberSequenceKeypoint.new(1, 1),
	})
	grains.Color = ColorSequence.new(SABLE_CLAIR)
	grains.LightInfluence = 1
	grains.Parent = nappe
end

---------------------------------------------------------------------------
-- Construction
---------------------------------------------------------------------------

function Decor.construire(parent: Instance)
	local camp = Instance.new("Folder")
	camp.Name = "Camp"
	camp.Parent = parent

	local feu = Vector3.new(Camp.FEU.x, 0, Camp.FEU.z)
	for _, t in Camp.TENTES do
		tente(CFrame.lookAt(Vector3.new(t.x, 0, t.z), feu), true, camp)
	end
	autourDuFeu(camp)
	for _, c in Camp.CHAMEAUX do
		chameau(c, camp)
	end
	for _, j in Camp.JARRES do
		reserveDEau(j.x, j.z, camp)
	end
	for _, a in Camp.ACACIAS do
		acacia(a.x, a.z, a.taille, camp)
	end
	for _, p in Camp.PIERRES do
		pierre(p, camp)
	end
	for _, b in Camp.BUISSONS do
		buisson(b, camp)
	end

	-- Plus loin, derrière les limites : d'autres tentes et quelques feux.
	local loin = Instance.new("Folder")
	loin.Name = "CampsLointains"
	loin.Parent = parent
	for _, t in Camp.CAMPS_LOINTAINS.tentes do
		tente(CFrame.new(t.x, 0, t.z) * CFrame.Angles(0, t.cap, 0), false, loin)
	end
	for _, f in Camp.CAMPS_LOINTAINS.feux do
		local foyer = leger(piece("Foyer", Vector3.new(1, 1, 1), CFrame.new(f.x, 0.6, f.z), BOIS, Enum.Material.Wood, loin), true)
		foyer.Transparency = 1
		local flamme = Instance.new("Fire")
		flamme.Size = 3
		flamme.Heat = 6
		flamme.Color = Color3.fromRGB(255, 140, 50)
		flamme.SecondaryColor = Color3.fromRGB(255, 60, 20)
		flamme.Parent = foyer
		local lueur = Instance.new("PointLight")
		lueur.Color = Color3.fromRGB(255, 150, 70)
		lueur.Range = 18
		lueur.Brightness = 1.6
		lueur.Parent = foyer
	end

	sableQuiCourt(parent)
end

return Decor
