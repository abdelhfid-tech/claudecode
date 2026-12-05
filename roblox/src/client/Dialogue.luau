-- Le récit à l'écran, comme dans la démo web (demo/index.html) : les noms au-dessus des gens du
-- camp, l'invite « Parler » (ProximityPrompt), la fenêtre de dialogue en machine à écrire, les
-- choix, la carte du chapitre sous l'arc, la citation sourcée, la quête et le codex.
--
-- Le texte vient de src/shared/Recit.luau, mot pour mot. Règles tenues ici :
--   - une citation sourcée est montrée entière, avec sa source, et la musique se tait (Sons.silence) ;
--   - la musique se tait aussi quand on lit le codex ;
--   - personne n'écrit rien : on choisit parmi les réponses du jeu, jamais de texte libre.
--
-- Le dialogue se joue pour ce joueur seul. Le serveur ne reçoit que deux nouvelles (« Recit ») :
-- "conseil" quand le conseil chez Râfi' est fini, "depart_lu" quand la scène du départ est lue.

local Players = game:GetService("Players")
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local RunService = game:GetService("RunService")
local TweenService = game:GetService("TweenService")
local UserInputService = game:GetService("UserInputService")
local ProximityPromptService = game:GetService("ProximityPromptService")
local GuiService = game:GetService("GuiService")

local Isnad = ReplicatedStorage:WaitForChild("Isnad")
local Recit = require(Isnad:WaitForChild("Recit"))
local Config = require(Isnad:WaitForChild("Config"))
local H = require(script.Parent:WaitForChild("Habillage"))

local reseau = ReplicatedStorage:WaitForChild("IsnadReseau")
local evRecit = reseau:WaitForChild("Recit") :: RemoteEvent

local joueur = Players.LocalPlayer

local Dialogue = {}

type Options = {
	t: (string) -> string,
	langue: string,
	ecran: ScreenGui,
	sons: any?, -- le module Sons : jouer(nom), silence(actif)
	course: any?, -- le module Course : suspendre(oui)
	raconter: ({ string }) -> (), -- la légende en haut de l'écran
	avis: (string) -> (), -- un avis court (texte déjà traduit)
}

local options: Options

local function t(cle: string): string
	return options.t(cle)
end

local function tx(texte: any): string
	return Recit.texte(texte, options.langue)
end

local function sonner(nom: string)
	if options.sons then
		options.sons.jouer(nom)
	end
end

local function silence(actif: boolean)
	if options.sons and options.sons.silence then
		options.sons.silence(actif)
	end
end

---------------------------------------------------------------------------
-- État
---------------------------------------------------------------------------

local phase: string? = nil
local parle = false -- une scène est en cours : le joueur ne marche pas, les invites se cachent
local codexOuvert = false
local jeton = 0 -- numéro de la file de scènes ; annuler la file l'augmente
local fileScenes: { { nom: string, puis: (() -> ())? } } = {}
local enScene = false
local attente: thread? = nil -- la scène attend qu'on touche l'écran
local ecriture = false -- le texte s'écrit encore
local ecritureFinie = false
local choix: thread? = nil -- la scène attend un choix
local choixPret = 0 -- les choix n'acceptent un tap qu'après ce moment (os.clock)
local choixBoutons: { TextButton } = {}
local codexLu: { string } = {}
local codexNeufs = 0
local objectifId: string? = nil
local dunesVues = false
local dernierRappel = 0

---------------------------------------------------------------------------
-- L'interface
---------------------------------------------------------------------------

local racine: Frame
local hud: Frame
local objectif: Frame
local objectifTexte: TextLabel
local objectifEchelle: UIScale
local boutonCodex: TextButton
local pastilleCodex: TextLabel
local tapEcran: TextButton
local dlg: Frame
local dlgFond: Frame
local dlgTexte: TextLabel
local dlgOptions: Frame
local dlgSceau: Frame
local dlgTete: Frame
local dlgNom: TextLabel
local dlgContenu: Frame
local dlgTitre: TextLabel
local dlgA: TextLabel
local dlgSuite: TextLabel
local dlgMarges: UIPadding
local carte: CanvasGroup
local carteTitre: TextLabel
local carteSous: TextLabel
local carteEchelle: UIScale
local citation: Frame
local citationTexte: TextLabel
local citationSource: TextLabel
local codex: TextButton
local codexNav: ScrollingFrame
local codexArticle: ScrollingFrame
local codexCategorie: TextLabel
local codexTitre: TextLabel
local codexTexte: TextLabel
local codexSource: TextLabel
local codexTitreLivre: TextLabel

local function liste(parent: Instance, sens: Enum.FillDirection, ecart: number): UIListLayout
	local l = Instance.new("UIListLayout")
	l.FillDirection = sens
	l.Padding = UDim.new(0, ecart)
	l.SortOrder = Enum.SortOrder.LayoutOrder
	l.Parent = parent
	return l
end

-- Une étiquette en dégradé (onglet de la quête, plaque du nom, catégorie du codex) : le dégradé
-- est sur le cadre, le texte à part, car un UIGradient teinte aussi les lettres de son parent.
local function etiquetteCouleur(nom: string, parent: Instance, texte: string, haut: Color3, bas: Color3, couleurTexte: Color3, taille: number): (Frame, TextLabel)
	local f = Instance.new("Frame")
	f.Name = nom
	f.AutomaticSize = Enum.AutomaticSize.XY
	f.Size = UDim2.new()
	f.BorderSizePixel = 0
	f.Parent = parent
	H.degrade(f, haut, bas)
	H.coins(f, 10)
	H.trait(f, 3)
	H.marges(f, 12, 12, 3, 5)
	local l = H.texte("Texte", f, H.TITRE, taille, couleurTexte)
	l.AutomaticSize = Enum.AutomaticSize.XY
	l.Size = UDim2.new()
	l.TextWrapped = false
	l.Text = texte
	return f, l
end

-- Le sceau du personnage : un disque de nuit, un anneau à sa couleur, et l'étoile à huit branches
-- (deux carrés dont l'un tourné d'un huitième de tour). Aucune écriture.
local sceauPieces: { GuiObject } = {}
local sceauTraits: { UIStroke } = {}
local function construireSceau(parent: Instance): Frame
	local s = Instance.new("Frame")
	s.Name = "Sceau"
	s.Size = UDim2.fromOffset(92, 92)
	s.Position = UDim2.fromOffset(18, 24)
	s.BackgroundColor3 = Color3.fromRGB(14, 12, 29)
	s.BorderSizePixel = 0
	s.ZIndex = 3
	s.Parent = parent
	H.coins(s, 46)
	table.insert(sceauTraits, H.trait(s, 4, H.OR))
	local anneau = Instance.new("Frame")
	anneau.AnchorPoint = Vector2.new(0.5, 0.5)
	anneau.Position = UDim2.fromScale(0.5, 0.5)
	anneau.Size = UDim2.fromScale(0.7, 0.7)
	anneau.BackgroundTransparency = 1
	anneau.ZIndex = 3
	anneau.Parent = s
	H.coins(anneau, 40)
	table.insert(sceauTraits, H.trait(anneau, 2, H.OR))
	for _, angle in { 0, 45 } do
		local c = Instance.new("Frame")
		c.AnchorPoint = Vector2.new(0.5, 0.5)
		c.Position = UDim2.fromScale(0.5, 0.5)
		c.Size = UDim2.fromOffset(24, 24)
		c.Rotation = angle
		c.BackgroundColor3 = H.OR
		c.BorderSizePixel = 0
		c.ZIndex = 3
		c.Parent = s
		table.insert(sceauPieces, c)
	end
	local point = Instance.new("Frame")
	point.AnchorPoint = Vector2.new(0.5, 0.5)
	point.Position = UDim2.fromScale(0.5, 0.5)
	point.Size = UDim2.fromOffset(6, 6)
	point.BackgroundColor3 = H.CREME
	point.BorderSizePixel = 0
	point.ZIndex = 4
	point.Parent = s
	H.coins(point, 3)
	return s
end

local function teinterSceau(couleur: Color3)
	for _, p in sceauPieces do
		p.BackgroundColor3 = couleur
	end
	for _, s in sceauTraits do
		s.Color = couleur
	end
end

local function construireHud()
	-- En haut à gauche, sous la barre de Roblox : la quête, puis le codex.
	hud = Instance.new("Frame")
	hud.Name = "Hud"
	hud.BackgroundTransparency = 1
	hud.Position = UDim2.fromOffset(16, 66)
	hud.Size = UDim2.fromOffset(340, 0)
	hud.AutomaticSize = Enum.AutomaticSize.Y
	hud.Parent = racine
	liste(hud, Enum.FillDirection.Vertical, 12)

	objectif = Instance.new("Frame")
	objectif.Name = "Quete"
	objectif.LayoutOrder = 1
	objectif.Size = UDim2.new(1, 0, 0, 0)
	objectif.AutomaticSize = Enum.AutomaticSize.Y
	objectif.BackgroundColor3 = H.TRAIT
	objectif.BackgroundTransparency = 0.22
	objectif.Visible = false
	objectif.Parent = hud
	H.coins(objectif, 16)
	H.trait(objectif, 3)
	H.marges(objectif, 14, 14, 10, 12)
	liste(objectif, Enum.FillDirection.Vertical, 6)
	objectifEchelle = Instance.new("UIScale")
	objectifEchelle.Parent = objectif

	local onglet = etiquetteCouleur("Onglet", objectif, "! " .. t("nom_objectif"), H.OR_CLAIR, H.OR_SOMBRE, H.TRAIT, 16)
	onglet.LayoutOrder = 1

	objectifTexte = H.texte("Texte", objectif, H.LECTURE_GRASSE, 18, H.BLANC)
	objectifTexte.LayoutOrder = 2
	objectifTexte.Size = UDim2.new(1, 0, 0, 0)
	objectifTexte.AutomaticSize = Enum.AutomaticSize.Y
	H.contourTexte(objectifTexte, 1.5)

	boutonCodex = H.bouton("Codex", t("bouton_codex"), "or_", hud, 21)
	boutonCodex.LayoutOrder = 2
	boutonCodex.Size = UDim2.fromOffset(150, 54)
	boutonCodex.Visible = false
	pastilleCodex = H.pastille(boutonCodex)
end

local function construireDialogue()
	-- Pendant une scène, un tap n'importe où fait avancer (sauf pendant un choix).
	tapEcran = Instance.new("TextButton")
	tapEcran.Name = "Toucher"
	tapEcran.Text = ""
	tapEcran.BackgroundTransparency = 1
	tapEcran.Size = UDim2.fromScale(1, 1)
	tapEcran.Visible = false
	tapEcran.ZIndex = 20
	tapEcran.Parent = racine

	dlg = H.panneau("Dialogue", racine, 20, true)
	dlg.AnchorPoint = Vector2.new(0.5, 1)
	dlg.Position = UDim2.new(0.5, 0, 1, -18)
	dlg.Size = UDim2.new(1, -32, 0, 0)
	dlg.Visible = false
	dlg.ZIndex = 6
	local bornes = Instance.new("UISizeConstraint")
	bornes.MaxSize = Vector2.new(820, math.huge)
	bornes.MinSize = Vector2.new(0, 140)
	bornes.Parent = dlg

	dlgFond = H.fond(dlg)
	-- Le contenu dans un cadre à lui : la liste ne doit pas ranger le filet d'or du panneau.
	dlgContenu = Instance.new("Frame")
	dlgContenu.Name = "Contenu"
	dlgContenu.BackgroundTransparency = 1
	dlgContenu.Size = UDim2.new(1, 0, 0, 0)
	dlgContenu.AutomaticSize = Enum.AutomaticSize.Y
	dlgContenu.Parent = dlgFond
	dlgMarges = Instance.new("UIPadding")
	dlgMarges.PaddingLeft = UDim.new(0, 130)
	dlgMarges.PaddingRight = UDim.new(0, 26)
	dlgMarges.PaddingTop = UDim.new(0, 32)
	dlgMarges.PaddingBottom = UDim.new(0, 24)
	dlgMarges.Parent = dlgContenu
	liste(dlgContenu, Enum.FillDirection.Vertical, 14)
	local hauteurMin = Instance.new("UISizeConstraint")
	hauteurMin.MinSize = Vector2.new(0, 135)
	hauteurMin.Parent = dlgContenu

	dlgTexte = H.texte("Texte", dlgContenu, H.LECTURE_GRASSE, 21, H.BLANC)
	dlgTexte.LayoutOrder = 1
	dlgTexte.Size = UDim2.new(1, 0, 0, 0)
	dlgTexte.AutomaticSize = Enum.AutomaticSize.Y
	dlgTexte.LineHeight = 1.15
	H.contourTexte(dlgTexte, 1.5)

	dlgOptions = Instance.new("Frame")
	dlgOptions.Name = "Choix"
	dlgOptions.LayoutOrder = 2
	dlgOptions.BackgroundTransparency = 1
	dlgOptions.Size = UDim2.new(1, 0, 0, 0)
	dlgOptions.AutomaticSize = Enum.AutomaticSize.Y
	dlgOptions.Visible = false
	dlgOptions.Parent = dlgContenu
	local l = liste(dlgOptions, Enum.FillDirection.Vertical, 10)
	l.HorizontalAlignment = Enum.HorizontalAlignment.Left

	dlgSceau = construireSceau(dlg)

	-- La plaque du nom, sur le bord haut de la fenêtre : le nom, son titre, à qui il parle.
	dlgTete = Instance.new("Frame")
	dlgTete.Name = "Tete"
	dlgTete.BackgroundTransparency = 1
	dlgTete.Position = UDim2.fromOffset(122, -22)
	dlgTete.Size = UDim2.fromOffset(0, 40)
	dlgTete.AutomaticSize = Enum.AutomaticSize.X
	dlgTete.ZIndex = 4
	dlgTete.Parent = dlg
	local lt = liste(dlgTete, Enum.FillDirection.Horizontal, 8)
	lt.VerticalAlignment = Enum.VerticalAlignment.Center

	local plaque
	plaque, dlgNom = etiquetteCouleur("Nom", dlgTete, "", H.BRIQUE, H.BRIQUE_SOMBRE, H.BLANC, 22)
	plaque.LayoutOrder = 1
	H.contourTexte(dlgNom, 2)
	local function pastilleSombre(nom: string, ordre: number, couleur: Color3, police: Font): TextLabel
		local p = H.texte(nom, dlgTete, police, 15, couleur)
		p.LayoutOrder = ordre
		p.AutomaticSize = Enum.AutomaticSize.XY
		p.TextWrapped = false
		p.BackgroundTransparency = 0
		p.BackgroundColor3 = H.INDIGO_SOMBRE
		H.coins(p, 9)
		H.trait(p, 2.5)
		H.marges(p, 10, 10, 3, 4)
		return p
	end
	dlgTitre = pastilleSombre("Titre", 2, H.OR, H.LECTURE_GRASSE)
	dlgA = pastilleSombre("A", 3, H.SABLE, H.LECTURE_ITALIQUE)

	dlgSuite = H.texte("Suite", dlg, H.TITRE, 22, H.OR)
	dlgSuite.Text = "▼"
	dlgSuite.AnchorPoint = Vector2.new(1, 1)
	dlgSuite.Position = UDim2.new(1, -18, 1, -14)
	dlgSuite.Size = UDim2.fromOffset(24, 24)
	dlgSuite.TextXAlignment = Enum.TextXAlignment.Center
	dlgSuite.ZIndex = 4
	dlgSuite.Visible = false
	H.contourTexte(dlgSuite, 2)
	task.spawn(function()
		while true do
			task.wait(0.45)
			dlgSuite.TextTransparency = if dlgSuite.TextTransparency > 0 then 0 else 0.6
		end
	end)
end

-- Les claveaux de l'arc : bandes alternées rouge brique et crème (un dégradé à paliers).
local function claveaux(): ColorSequence
	local points = {}
	local n = 9
	for i = 0, n - 1 do
		local c = if i % 2 == 0 then H.BRIQUE_SOMBRE else H.CREME
		table.insert(points, ColorSequenceKeypoint.new(i / n, c))
		table.insert(points, ColorSequenceKeypoint.new(math.min(1, (i + 1) / n - 0.001), c))
	end
	points[#points] = ColorSequenceKeypoint.new(1, points[#points].Value)
	return ColorSequence.new(points)
end

local function construireCarte()
	carte = Instance.new("CanvasGroup")
	carte.Name = "Carte"
	carte.AnchorPoint = Vector2.new(0.5, 0.5)
	carte.Position = UDim2.fromScale(0.5, 0.47)
	carte.Size = UDim2.fromOffset(380, 470)
	carte.BackgroundColor3 = Color3.fromRGB(27, 32, 72)
	carte.GroupTransparency = 1
	carte.Visible = false
	carte.ZIndex = 8
	carte.Parent = racine
	H.coins(carte, 10)
	H.trait(carte, 5, H.OR)
	carteEchelle = Instance.new("UIScale")
	carteEchelle.Parent = carte

	-- L'arc outrepassé : une baie à sommet en demi-cercle, découpée en bas par son cadre.
	local baie = Instance.new("Frame")
	baie.Name = "Baie"
	baie.AnchorPoint = Vector2.new(0.5, 0)
	baie.Position = UDim2.new(0.5, 0, 0, 26)
	baie.Size = UDim2.new(1, -52, 1, -52)
	baie.BackgroundTransparency = 1
	baie.ClipsDescendants = true
	baie.Parent = carte

	local pierre = Instance.new("Frame")
	pierre.Name = "Pierre"
	pierre.Size = UDim2.new(1, 0, 1, 200)
	pierre.BackgroundColor3 = H.CREME_SOMBRE
	pierre.BorderSizePixel = 0
	pierre.Parent = baie
	H.coins(pierre, 200)

	local ouverture = Instance.new("Frame")
	ouverture.Name = "Ouverture"
	ouverture.AnchorPoint = Vector2.new(0.5, 0)
	ouverture.Position = UDim2.new(0.5, 0, 0, 30)
	ouverture.Size = UDim2.new(1, -60, 1, 200)
	ouverture.BorderSizePixel = 0
	ouverture.Parent = baie
	H.coins(ouverture, 200)
	H.degrade(ouverture, Color3.fromRGB(10, 12, 26), Color3.fromRGB(32, 30, 78))
	local arc = H.trait(ouverture, 16, H.BLANC)
	local bandes = Instance.new("UIGradient")
	bandes.Color = claveaux()
	bandes.Parent = arc

	local mots = Instance.new("Frame")
	mots.Name = "Mots"
	mots.AnchorPoint = Vector2.new(0.5, 0)
	mots.Position = UDim2.new(0.5, 0, 0.42, 0)
	mots.Size = UDim2.new(1, -110, 0, 0)
	mots.AutomaticSize = Enum.AutomaticSize.Y
	mots.BackgroundTransparency = 1
	mots.Parent = carte
	local lm = liste(mots, Enum.FillDirection.Vertical, 8)
	lm.HorizontalAlignment = Enum.HorizontalAlignment.Center

	carteTitre = H.texte("Titre", mots, H.TITRE, 40, H.BLANC)
	carteTitre.Size = UDim2.new(1, 0, 0, 0)
	carteTitre.AutomaticSize = Enum.AutomaticSize.Y
	carteTitre.TextXAlignment = Enum.TextXAlignment.Center
	carteTitre.LayoutOrder = 1
	H.contourTexte(carteTitre, 3)
	carteSous = H.texte("Sous", mots, H.LECTURE_GRASSE, 16, H.OR)
	carteSous.Size = UDim2.new(1, 0, 0, 0)
	carteSous.AutomaticSize = Enum.AutomaticSize.Y
	carteSous.TextXAlignment = Enum.TextXAlignment.Center
	carteSous.LayoutOrder = 2
	H.contourTexte(carteSous, 1.5)
end

local function construireCitation()
	citation = Instance.new("Frame")
	citation.Name = "Citation"
	citation.Size = UDim2.fromScale(1, 1)
	citation.BackgroundColor3 = Color3.new(0, 0, 0)
	citation.BackgroundTransparency = 0.45
	citation.Visible = false
	citation.ZIndex = 9
	citation.Parent = racine

	local f = H.feuillet("Feuillet", citation)
	f.AnchorPoint = Vector2.new(0.5, 0.5)
	f.Position = UDim2.fromScale(0.5, 0.5)
	f.Size = UDim2.new(1, -40, 0, 0)
	f.AutomaticSize = Enum.AutomaticSize.Y
	local bornes = Instance.new("UISizeConstraint")
	bornes.MaxSize = Vector2.new(640, math.huge)
	bornes.Parent = f
	H.marges(f, 34, 34, 30, 30)
	local l = liste(f, Enum.FillDirection.Vertical, 16)
	l.HorizontalAlignment = Enum.HorizontalAlignment.Center
	local filet = H.trait(f, 3)
	filet.Color = H.TRAIT

	citationTexte = H.texte("Texte", f, H.LECTURE_ITALIQUE, 24, H.ENCRE)
	citationTexte.Size = UDim2.new(1, 0, 0, 0)
	citationTexte.AutomaticSize = Enum.AutomaticSize.Y
	citationTexte.TextXAlignment = Enum.TextXAlignment.Center
	citationTexte.LineHeight = 1.2
	citationTexte.LayoutOrder = 1
	citationSource = H.texte("Source", f, H.TITRE, 18, H.BRIQUE_SOMBRE)
	citationSource.Size = UDim2.new(1, 0, 0, 0)
	citationSource.AutomaticSize = Enum.AutomaticSize.Y
	citationSource.TextXAlignment = Enum.TextXAlignment.Center
	citationSource.LayoutOrder = 2
end

local function construireCodex()
	-- Le fond assombri : le toucher ferme le codex.
	codex = Instance.new("TextButton")
	codex.Name = "Codex"
	codex.Text = ""
	codex.AutoButtonColor = false
	codex.Size = UDim2.fromScale(1, 1)
	codex.BackgroundColor3 = Color3.new(0, 0, 0)
	codex.BackgroundTransparency = 0.45
	codex.Visible = false
	codex.ZIndex = 10
	codex.Parent = racine

	local livre = H.panneau("Livre", codex, 22)
	livre.AnchorPoint = Vector2.new(0.5, 0.5)
	livre.Position = UDim2.fromScale(0.5, 0.52)
	livre.Size = UDim2.new(1, -36, 1, -110)
	livre.Active = true -- un toucher sur le livre ne le ferme pas
	local bornes = Instance.new("UISizeConstraint")
	bornes.MaxSize = Vector2.new(860, 600)
	bornes.Parent = livre
	local fond = H.fond(livre)
	H.marges(fond, 22, 22, 18, 20)

	codexTitreLivre = H.texte("Titre", fond, H.TITRE, 30, H.BLANC)
	codexTitreLivre.Size = UDim2.new(1, 0, 0, 38)
	H.contourTexte(codexTitreLivre, 2.5)

	local fermer = H.bouton("Fermer", "X", "brique", livre, 24)
	fermer.AnchorPoint = Vector2.new(0.5, 0.5)
	fermer.Position = UDim2.new(1, -6, 0, 6)
	fermer.Size = UDim2.fromOffset(52, 54)
	fermer.ZIndex = 3
	fermer.Activated:Connect(function()
		Dialogue.fermerCodex()
	end)

	codexNav = Instance.new("ScrollingFrame")
	codexNav.Name = "Pages"
	codexNav.Position = UDim2.fromOffset(0, 48)
	codexNav.Size = UDim2.new(1, 0, 0, 74)
	codexNav.BackgroundTransparency = 1
	codexNav.BorderSizePixel = 0
	codexNav.ScrollBarThickness = 4
	codexNav.ScrollingDirection = Enum.ScrollingDirection.X
	codexNav.AutomaticCanvasSize = Enum.AutomaticSize.X
	codexNav.CanvasSize = UDim2.new()
	codexNav.Parent = fond
	local ln = liste(codexNav, Enum.FillDirection.Horizontal, 10)
	ln.VerticalAlignment = Enum.VerticalAlignment.Center
	H.marges(codexNav, 4, 4, 4, 8)

	local feuille = H.feuillet("Feuillet", fond)
	feuille.Position = UDim2.fromOffset(0, 132)
	feuille.Size = UDim2.new(1, 0, 1, -132)

	codexArticle = Instance.new("ScrollingFrame")
	codexArticle.Name = "Article"
	codexArticle.Size = UDim2.fromScale(1, 1)
	codexArticle.BackgroundTransparency = 1
	codexArticle.BorderSizePixel = 0
	codexArticle.ScrollBarThickness = 6
	codexArticle.ScrollBarImageColor3 = H.ENCRE
	codexArticle.ScrollingDirection = Enum.ScrollingDirection.Y
	codexArticle.AutomaticCanvasSize = Enum.AutomaticSize.Y
	codexArticle.CanvasSize = UDim2.new()
	codexArticle.Parent = feuille
	H.marges(codexArticle, 24, 24, 20, 20)
	liste(codexArticle, Enum.FillDirection.Vertical, 12)

	local pastilleCategorie
	pastilleCategorie, codexCategorie = etiquetteCouleur("Categorie", codexArticle, "", H.BRIQUE, H.BRIQUE_SOMBRE, H.BLANC, 16)
	pastilleCategorie.LayoutOrder = 1
	H.contourTexte(codexCategorie, 1.5)
	codexTitre = H.texte("Titre", codexArticle, H.TITRE, 28, Color3.fromRGB(122, 40, 26))
	codexTitre.LayoutOrder = 2
	codexTitre.Size = UDim2.new(1, -12, 0, 0)
	codexTitre.AutomaticSize = Enum.AutomaticSize.Y
	codexTexte = H.texte("Texte", codexArticle, H.LECTURE, 19, H.ENCRE)
	codexTexte.LayoutOrder = 3
	codexTexte.Size = UDim2.new(1, -12, 0, 0)
	codexTexte.AutomaticSize = Enum.AutomaticSize.Y
	codexTexte.LineHeight = 1.25
	codexSource = H.texte("Source", codexArticle, H.LECTURE_ITALIQUE, 16, Color3.fromRGB(140, 104, 70))
	codexSource.LayoutOrder = 4
	codexSource.Size = UDim2.new(1, -12, 0, 0)
	codexSource.AutomaticSize = Enum.AutomaticSize.Y
end

---------------------------------------------------------------------------
-- Les commandes : marcher ou non, les invites
---------------------------------------------------------------------------

local controles: any = nil
local function marcher(oui: boolean)
	if controles == nil then
		local ok, module = pcall(function()
			return require(joueur:WaitForChild("PlayerScripts"):WaitForChild("PlayerModule") :: ModuleScript)
		end)
		if ok and module then
			controles = (module :: any):GetControls()
		end
	end
	if controles then
		if oui then
			controles:Enable()
		else
			controles:Disable()
		end
	end
	if options.course and options.course.suspendre then
		options.course.suspendre(not oui)
	end
end

local function majInvites()
	ProximityPromptService.Enabled = not parle and not codexOuvert and (phase == "camp" or phase == "lisiere")
end

local function racineJoueur(): BasePart?
	local personnage = joueur.Character
	return if personnage then personnage:FindFirstChild("HumanoidRootPart") :: BasePart? else nil
end

---------------------------------------------------------------------------
-- La quête et le codex
---------------------------------------------------------------------------

local function majObjectif(id: string?)
	objectifId = id
	objectif.Visible = id ~= nil
	if id then
		objectifTexte.Text = tx(Recit.OBJECTIFS[id])
		objectifEchelle.Scale = 0.85
		TweenService:Create(objectifEchelle, TweenInfo.new(0.45, Enum.EasingStyle.Back, Enum.EasingDirection.Out), { Scale = 1 }):Play()
	end
end

-- On s'éloigne du camp avant le conseil : la quête se rappelle à nous (au plus toutes les 6 s).
local function rappelerObjectif()
	if not objectif.Visible or os.clock() < dernierRappel then
		return
	end
	dernierRappel = os.clock() + Config.RAPPEL_OBJECTIF
	objectifEchelle.Scale = 1.12
	TweenService:Create(objectifEchelle, TweenInfo.new(0.6, Enum.EasingStyle.Elastic, Enum.EasingDirection.Out), { Scale = 1 }):Play()
end

local function majCodexBtn()
	boutonCodex.Visible = #codexLu > 0 and phase ~= "rencontre"
	pastilleCodex.Visible = codexNeufs > 0
	pastilleCodex.Text = tostring(codexNeufs)
end

local function ajouterCodex(id: string)
	if table.find(codexLu, id) or not Recit.CODEX[id] then
		return
	end
	table.insert(codexLu, id)
	codexNeufs += 1
	sonner("page")
	options.avis(t("avis_codex") .. " " .. tx(Recit.CODEX[id].titre))
	majCodexBtn()
end

local boutonsPages: { [string]: TextButton } = {}
local function montrerFeuillet(id: string)
	local f = Recit.CODEX[id]
	codexCategorie.Text = tx(f.categorie)
	codexTitre.Text = tx(f.titre)
	codexTexte.Text = tx(f.texte)
	codexSource.Text = if f.source then tx(f.source) else ""
	codexSource.Visible = f.source ~= nil
	codexArticle.CanvasPosition = Vector2.zero
	for k, b in boutonsPages do
		H.teinter(b, if k == id then "or_" else "indigo")
	end
end

function Dialogue.ouvrirCodex(id: string?)
	if #codexLu == 0 or parle then
		return
	end
	for _, b in boutonsPages do
		b:Destroy()
	end
	boutonsPages = {}
	for rang, k in codexLu do
		local f = Recit.CODEX[k]
		local b = H.bouton("Page_" .. k, tx(f.titre), "indigo", codexNav, 17)
		b.LayoutOrder = rang
		b.Size = UDim2.fromOffset(230, 58)
		b.Activated:Connect(function()
			sonner("clic")
			montrerFeuillet(k)
		end)
		boutonsPages[k] = b
	end
	codexTitreLivre.Text = t("bouton_codex")
	montrerFeuillet(id or codexLu[#codexLu])
	codexOuvert = true
	codexNeufs = 0
	majCodexBtn()
	majInvites()
	codex.Visible = true
	silence(true)
	sonner("page")
end

function Dialogue.fermerCodex()
	if not codexOuvert then
		return
	end
	codexOuvert = false
	codex.Visible = false
	silence(false)
	majInvites()
end

---------------------------------------------------------------------------
-- Les scènes
---------------------------------------------------------------------------

local function majSuite()
	dlgSuite.Visible = dlg.Visible and attente ~= nil and not ecriture and choix == nil
	tapEcran.Visible = parle and choix == nil
end

-- Attendre qu'on touche l'écran (ou Espace, Entrée, E, A à la manette).
local function suite()
	attente = coroutine.running()
	majSuite()
	coroutine.yield()
	majSuite()
end

local function avancer()
	if ecriture then
		ecritureFinie = true
		return
	end
	local th = attente
	if th then
		attente = nil
		task.spawn(th)
	end
end

-- La machine à écrire. Une scène annulée en plein milieu cesse d'écrire (ecritureCourante).
local ecritureCourante: any = nil
local function ecrire(texte: string)
	local moi = {}
	ecritureCourante = moi
	dlgTexte.Text = texte
	dlgTexte.MaxVisibleGraphemes = 0
	ecriture = true
	ecritureFinie = false
	majSuite()
	local total = utf8.len(texte) or #texte
	local debut = os.clock()
	while ecritureCourante == moi and not ecritureFinie do
		local n = math.floor((os.clock() - debut) / Config.VITESSE_DIALOGUE)
		if n >= total then
			break
		end
		dlgTexte.MaxVisibleGraphemes = n
		RunService.Heartbeat:Wait()
	end
	if ecritureCourante == moi then
		dlgTexte.MaxVisibleGraphemes = -1
		ecriture = false
		ecritureCourante = nil
	end
end

local function fermerDialogue()
	dlg.Visible = false
	dlgOptions.Visible = false
	for _, b in choixBoutons do
		b:Destroy()
	end
	choixBoutons = {}
	majSuite()
end

-- La voix du récit (qui = nil) ou une réplique ; a : à qui elle s'adresse.
local function ligne(qui: string?, texte: any, a: string?)
	local d = if qui then Recit.PERSONNAGES[qui] else nil
	dlg.Visible = true
	dlgOptions.Visible = false
	dlgSceau.Visible = d ~= nil
	dlgTete.Visible = d ~= nil
	dlgMarges.PaddingLeft = UDim.new(0, if d then 130 else 30)
	dlgTexte.FontFace = if d then H.LECTURE_GRASSE else H.LECTURE_ITALIQUE
	dlgTexte.TextColor3 = if d then H.BLANC else H.SABLE
	if d then
		teinterSceau(Color3.fromHex(d.sceau))
		dlgNom.Text = tx(d.nom)
		dlgTitre.Text = if d.titre then tx(d.titre) else ""
		dlgTitre.Visible = d.titre ~= nil and workspace.CurrentCamera.ViewportSize.X >= 700
		dlgA.Text = if a and Recit.PERSONNAGES[a] then t("nom_a") .. " " .. tx(Recit.PERSONNAGES[a].nom) else ""
		dlgA.Visible = dlgA.Text ~= ""
	end
	local j = jeton
	ecrire(tx(texte))
	if j ~= jeton then
		return
	end
	suite()
end

-- Les réponses : des boutons numérotés. libre : on peut prendre congé ; vus : déjà demandées.
local function choisirOption(question: any, reponses: { any }, libre: boolean, vus: { [any]: boolean }?): any
	local j = jeton
	dlg.Visible = true
	dlgSceau.Visible = false
	dlgTete.Visible = false
	dlgMarges.PaddingLeft = UDim.new(0, 30)
	dlgTexte.FontFace = H.LECTURE_ITALIQUE
	dlgTexte.TextColor3 = H.SABLE
	ecrire(tx(question))
	if j ~= jeton then
		return nil
	end

	for _, b in choixBoutons do
		b:Destroy()
	end
	choixBoutons = {}
	local function ajouter(texte: string, rang: number, o: any, conge: boolean, vu: boolean)
		local b = H.bouton("Choix" .. rang, texte, if conge then "brique" else "indigo", dlgOptions, if conge then 18 else 17)
		b.LayoutOrder = rang
		-- Une réponse longue tient sur deux ou trois lignes.
		local signes = utf8.len(texte) or #texte
		b.Size = if conge then UDim2.fromOffset(170, 50) else UDim2.new(1, 0, 0, if signes > 50 then 80 else 56)
		local l = H.texteBouton(b)
		l.FontFace = if conge then H.TITRE else H.LECTURE_GRASSE
		if not conge then
			l.TextXAlignment = Enum.TextXAlignment.Left
			l.TextTransparency = if vu then 0.35 else 0
			local m = l:FindFirstChildOfClass("UIPadding")
			if m then
				m.PaddingLeft = UDim.new(0, 54)
			end
			-- Le numéro : un rond d'or (touche 1 à 4 au clavier).
			local rond = Instance.new("Frame")
			rond.Name = "Numero"
			rond.AnchorPoint = Vector2.new(0, 0.5)
			rond.Position = UDim2.new(0, 10, 0.5, 0)
			rond.Size = UDim2.fromOffset(32, 32)
			rond.BorderSizePixel = 0
			rond.Parent = l.Parent
			H.degrade(rond, H.OR_CLAIR, H.OR_SOMBRE)
			H.coins(rond, 16)
			H.trait(rond, 2.5)
			local chiffre = H.texte("Chiffre", rond, H.TITRE, 16, H.TRAIT)
			chiffre.Size = UDim2.fromScale(1, 1)
			chiffre.TextXAlignment = Enum.TextXAlignment.Center
			chiffre.TextYAlignment = Enum.TextYAlignment.Center
			chiffre.Text = tostring(rang)
		end
		b.Activated:Connect(function()
			-- Un tap lancé pour faire défiler le texte ne doit pas choisir une réponse par accident.
			if os.clock() < choixPret or choix == nil then
				return
			end
			local th = choix
			choix = nil
			sonner("clic")
			task.spawn(th, o)
		end)
		table.insert(choixBoutons, b)
	end
	for rang, o in reponses do
		ajouter(tx(o.texte), rang, o, false, vus ~= nil and vus[o] == true)
	end
	if libre then
		ajouter(t("bouton_conge"), #reponses + 1, false, true, false)
	end
	dlgOptions.Visible = true
	choixPret = os.clock() + 0.35
	choix = coroutine.running()
	majSuite()
	if UserInputService.GamepadEnabled and choixBoutons[1] then
		GuiService.SelectedObject = choixBoutons[1]
	end
	local o = coroutine.yield()
	GuiService.SelectedObject = nil
	dlgOptions.Visible = false
	for _, b in choixBoutons do
		b:Destroy()
	end
	choixBoutons = {}
	majSuite()
	return o
end

local function choisirAuClavier(n: number)
	local b = choixBoutons[n]
	if b and choix and os.clock() >= choixPret then
		local th = choix
		choix = nil
		sonner("clic")
		-- Retrouver l'option du bouton : même ordre que la liste.
		task.spawn(th, n)
	end
end

local function carteDuChapitre(titre: any, sous: any)
	local j = jeton
	carteTitre.Text = tx(titre)
	carteSous.Text = tx(sous)
	carte.Visible = true
	carte.GroupTransparency = 1
	carteEchelle.Scale = 0.88
	TweenService:Create(carte, TweenInfo.new(0.6), { GroupTransparency = 0 }):Play()
	TweenService:Create(carteEchelle, TweenInfo.new(0.7, Enum.EasingStyle.Back, Enum.EasingDirection.Out), { Scale = 1 }):Play()
	sonner("duff")
	-- La carte se ferme seule après DUREE_CARTE, ou au premier tap. Le minuteur ne réveille que
	-- cette attente-ci : la même coroutine attendra ensuite la ligne suivante.
	local th = coroutine.running()
	local fini = false
	attente = th
	task.delay(Config.DUREE_CARTE, function()
		if not fini and attente == th then
			attente = nil
			task.spawn(th)
		end
	end)
	coroutine.yield()
	fini = true
	if j ~= jeton then
		return
	end
	TweenService:Create(carte, TweenInfo.new(0.6), { GroupTransparency = 1 }):Play()
	task.wait(0.7)
	if j == jeton then
		carte.Visible = false
	end
end

-- Une citation sourcée : entière, avec sa source, et la musique se tait le temps de la lire.
local function citer(texte: any, source: any)
	dlg.Visible = false
	local guillemets = if options.langue == "fr" then { "« ", " »" } else { "“", "”" }
	citationTexte.Text = guillemets[1] .. tx(texte) .. guillemets[2]
	citationSource.Text = "— " .. tx(source)
	local j = jeton
	silence(true)
	citation.Visible = true
	task.wait(0.5)
	if j ~= jeton then
		return
	end
	suite()
	if j == jeton then
		citation.Visible = false
		silence(false)
	end
end

-- Le personnage qui parle se tourne vers celui à qui il parle : côté client, rien à faire ici,
-- les gens du camp sont posés par le serveur. Le joueur, lui, se tourne vers celui qu'il écoute.
local function tournerVers(id: string)
	local dossier = workspace:FindFirstChild("IsnadPersonnages")
	local modele = dossier and dossier:FindFirstChild("Personnage_" .. id)
	local cible = modele and (modele :: Model).PrimaryPart
	local moi = racineJoueur()
	if cible and moi then
		local vers = Vector3.new(cible.Position.X, moi.Position.Y, cible.Position.Z)
		if (vers - moi.Position).Magnitude > 0.5 then
			moi.CFrame = CFrame.lookAt(moi.Position, vers)
		end
	end
end

local function etapes(suiteEtapes: { any }, j: number)
	for _, e in suiteEtapes do
		if j ~= jeton then
			return
		end
		local k = e[1]
		if k == "titre" then
			carteDuChapitre(e[2], e[3])
		elseif k == "nar" then
			ligne(nil, e[2], nil)
		elseif k == "dit" then
			ligne(e[2], e[3], e[4])
		elseif k == "citation" then
			citer(e[2], e[3])
		elseif k == "choix" then
			local r = choisirOption(e[2], e[3], false, nil)
			local o = if type(r) == "number" then e[3][r] else r
			if o and not o.juste then
				sonner("garde")
			end
			if o then
				etapes(o.suite or {}, j)
			end
		elseif k == "demander" then
			local vus = {}
			while j == jeton do
				local r = choisirOption(e[2], e[3], true, vus)
				local o = if type(r) == "number" then e[3][r] else r
				if not o then
					break
				end
				vus[o] = true
				etapes(o.suite or {}, j)
			end
		elseif k == "codex" then
			ajouterCodex(e[2])
		elseif k == "son" then
			sonner(e[2])
		elseif k == "objectif" then
			-- L'ouverture finit sur « consulter Râfi' » : plus vrai si le conseil a déjà eu lieu.
			if not (e[2] == "conseil" and phase ~= "camp") then
				majObjectif(e[2])
			end
		end
	end
end

local function derouler()
	local j = jeton
	-- Une scène ne joue jamais sous le codex : il se ferme (et la musique revient) avant.
	Dialogue.fermerCodex()
	enScene = true
	parle = true
	marcher(false)
	majInvites()
	majSuite()
	while #fileScenes > 0 and j == jeton do
		local s = table.remove(fileScenes, 1) :: { nom: string, puis: (() -> ())? }
		etapes(Recit.SCENES[s.nom] or {}, j)
		if j == jeton and s.puis then
			s.puis()
		end
	end
	if j ~= jeton then
		return
	end
	enScene = false
	parle = false
	fermerDialogue()
	marcher(true)
	majInvites()
end

local function jouerScene(nom: string, puis: (() -> ())?)
	table.insert(fileScenes, { nom = nom, puis = puis })
	if not enScene then
		task.spawn(derouler)
	end
end

-- Tout s'arrête (la phase a changé pour tout le monde) : la scène en cours est abandonnée.
local function annulerScenes()
	jeton += 1
	table.clear(fileScenes)
	local etaitEnScene = enScene
	enScene = false
	parle = false
	attente = nil
	choix = nil
	ecritureCourante = nil
	ecriture = false
	fermerDialogue()
	carte.Visible = false
	citation.Visible = false
	silence(codexOuvert)
	if etaitEnScene then
		marcher(true)
	end
	majInvites()
end

-- Parler à quelqu'un du camp.
local function parler(id: string)
	local nom = Recit.sceneDe(id, phase)
	if not nom or parle or codexOuvert then
		return
	end
	tournerVers(id)
	sonner("clic")
	jouerScene(nom, if nom == "conseil"
		then function()
			if phase == "camp" then
				evRecit:FireServer("conseil")
			end
		end
		else nil)
end

---------------------------------------------------------------------------
-- Les gens du camp : leur nom au-dessus de la tête, l'invite « Parler »
---------------------------------------------------------------------------

local etiquettes: { [Model]: BillboardGui } = {}
local marques: { [Model]: GuiObject } = {}

local function majMarques()
	for modele, marque in marques do
		marque.Visible = modele:GetAttribute("Personnage") == "rafi" and phase == "camp"
	end
end

local function habillerInvite(invite: ProximityPrompt)
	local modele = invite:FindFirstAncestorOfClass("Model")
	local id = modele and modele:GetAttribute("Personnage")
	local d = if type(id) == "string" then Recit.PERSONNAGES[id] else nil
	if d then
		invite.ActionText = t("bouton_parler")
		invite.ObjectText = tx(d.nom)
	end
end

local function etiqueter(modele: Instance)
	if not modele:IsA("Model") then
		return
	end
	local id = modele:GetAttribute("Personnage")
	local d = if type(id) == "string" then Recit.PERSONNAGES[id] else nil
	local tete = modele:WaitForChild("Racine", 10)
	if not d or not tete or modele.Parent == nil then
		return
	end
	local bb = Instance.new("BillboardGui")
	bb.Name = "Nom_" .. id
	bb.Adornee = tete :: BasePart
	bb.Size = UDim2.fromOffset(260, 78)
	bb.StudsOffsetWorldSpace = Vector3.new(0, 6.9, 0)
	bb.LightInfluence = 0
	bb.MaxDistance = 45
	bb.ResetOnSpawn = false
	local l = liste(bb, Enum.FillDirection.Vertical, 0)
	l.HorizontalAlignment = Enum.HorizontalAlignment.Center
	l.VerticalAlignment = Enum.VerticalAlignment.Bottom

	local marque = H.texte("Marque", bb, H.TITRE, 20, H.TRAIT)
	marque.LayoutOrder = 1
	marque.Text = "!"
	marque.Size = UDim2.fromOffset(30, 30)
	marque.TextXAlignment = Enum.TextXAlignment.Center
	marque.TextYAlignment = Enum.TextYAlignment.Center
	marque.BackgroundTransparency = 0
	H.degrade(marque, H.OR_CLAIR, H.OR_SOMBRE)
	H.coins(marque, 15)
	H.trait(marque, 2.5)
	marque.Visible = false
	marques[modele] = marque

	local nom = H.texte("Nom", bb, H.TITRE, 22, H.BLANC)
	nom.LayoutOrder = 2
	nom.Text = tx(d.nom)
	nom.Size = UDim2.new(1, 0, 0, 26)
	nom.TextXAlignment = Enum.TextXAlignment.Center
	H.contourTexte(nom, 2)
	if d.titre then
		local titre = H.texte("Titre", bb, H.LECTURE_GRASSE, 15, H.OR)
		titre.LayoutOrder = 3
		titre.Text = tx(d.titre)
		titre.Size = UDim2.new(1, 0, 0, 18)
		titre.TextXAlignment = Enum.TextXAlignment.Center
		H.contourTexte(titre, 1.5)
	end
	bb.Parent = joueur:WaitForChild("PlayerGui")
	etiquettes[modele] = bb
	majMarques()
	for _, objet in modele:GetDescendants() do
		if objet:IsA("ProximityPrompt") then
			habillerInvite(objet)
		end
	end
end

local function oublier(modele: Instance)
	local bb = etiquettes[modele :: Model]
	if bb then
		bb:Destroy()
		etiquettes[modele :: Model] = nil
	end
	marques[modele :: Model] = nil
end

local function suivreLesGens()
	local dossier = workspace:WaitForChild("IsnadPersonnages")
	for _, modele in dossier:GetChildren() do
		task.spawn(etiqueter, modele)
	end
	dossier.ChildAdded:Connect(function(modele)
		task.spawn(etiqueter, modele)
	end)
	dossier.ChildRemoved:Connect(oublier)
	dossier.DescendantAdded:Connect(function(objet)
		if objet:IsA("ProximityPrompt") then
			habillerInvite(objet)
		end
	end)
	ProximityPromptService.PromptTriggered:Connect(function(invite, qui)
		if qui ~= joueur or invite.Name ~= "Parler" then
			return
		end
		local modele = invite:FindFirstAncestorOfClass("Model")
		local id = modele and modele:GetAttribute("Personnage")
		if type(id) == "string" then
			parler(id)
		end
	end)
end

---------------------------------------------------------------------------
-- Le cercle de la lisière : des tirets de lumière au sol, là où l'on mène l'armée
---------------------------------------------------------------------------

local anneau: Model? = nil
local function construireAnneau()
	local m = Instance.new("Model")
	m.Name = "IsnadLisiere"
	local c = Recit.LISIERE.centre
	local r = Recit.LISIERE.rayon - 0.4
	local n = 30
	for i = 1, n do
		local a = (i / n) * math.pi * 2
		local p = Instance.new("Part")
		p.Name = "Tiret"
		p.Anchored = true
		p.CanCollide = false
		p.CanQuery = false
		p.CanTouch = false
		p.CastShadow = false
		p.Material = Enum.Material.Neon
		p.Color = H.OR
		p.Size = Vector3.new(1.1, 0.12, 0.35)
		p.CFrame = CFrame.new(c.x + math.cos(a) * r, 0.08, c.z + math.sin(a) * r) * CFrame.Angles(0, -a + math.pi / 2, 0)
		p.Parent = m
	end
	m.Parent = nil
	anneau = m
	task.spawn(function()
		local tps = 0
		while true do
			local dt = RunService.Heartbeat:Wait()
			tps += dt
			if m.Parent then
				local tr = 0.25 + (math.sin(tps * 3) + 1) * 0.2
				for _, p in m:GetChildren() do
					(p :: BasePart).Transparency = tr
				end
			end
		end
	end)
end

---------------------------------------------------------------------------
-- Les phases
---------------------------------------------------------------------------

local function appliquerPhase(nouvelle: any)
	if type(nouvelle) ~= "string" then
		return
	end
	local avant = phase
	phase = nouvelle
	if anneau then
		anneau.Parent = if nouvelle == "lisiere" then workspace else nil
	end
	hud.Visible = nouvelle ~= "rencontre"
	if nouvelle == "camp" then
		if avant ~= "camp" then
			annulerScenes()
			dunesVues = false
			majObjectif(nil)
			jouerScene("ouverture", function()
				options.raconter({ "aide_parler" })
			end)
		end
	elseif nouvelle == "lisiere" then
		-- Même si l'on parle encore à quelqu'un : un autre témoin a fini le conseil.
		if objectifId ~= "lisiere" then
			majObjectif("lisiere")
		end
	elseif nouvelle == "depart" then
		annulerScenes()
		majObjectif(nil)
		jouerScene("depart", function()
			evRecit:FireServer("depart_lu")
		end)
	elseif nouvelle == "marche" then
		if avant ~= "depart" and avant ~= "rencontre" then
			majObjectif(if dunesVues then "mirage" else "dunes")
		end
	elseif nouvelle == "rencontre" then
		annulerScenes()
		Dialogue.fermerCodex()
		majObjectif("mirage")
	elseif nouvelle == "defait" then
		majObjectif(nil)
		jouerScene("apres_mirage")
	end
	majMarques()
	majCodexBtn()
	majInvites()
end

-- Quatre fois par seconde : la scène des dunes en marche, le rappel de la quête au camp.
local function veiller()
	while true do
		task.wait(0.25)
		local moi = racineJoueur()
		if moi and not parle then
			if phase == "marche" and not dunesVues and moi.Position.Z < Recit.DUNES_Z then
				dunesVues = true
				jouerScene("dunes")
			elseif phase == "camp" and moi.Position.Z < Recit.LISIERE.centre.z then
				rappelerObjectif()
			end
		end
	end
end

---------------------------------------------------------------------------
-- Les touches
---------------------------------------------------------------------------

local CHIFFRES = {
	[Enum.KeyCode.One] = 1,
	[Enum.KeyCode.Two] = 2,
	[Enum.KeyCode.Three] = 3,
	[Enum.KeyCode.Four] = 4,
	[Enum.KeyCode.Five] = 5,
	[Enum.KeyCode.KeypadOne] = 1,
	[Enum.KeyCode.KeypadTwo] = 2,
	[Enum.KeyCode.KeypadThree] = 3,
	[Enum.KeyCode.KeypadFour] = 4,
	[Enum.KeyCode.KeypadFive] = 5,
}
local AVANCER = {
	[Enum.KeyCode.Space] = true,
	[Enum.KeyCode.Return] = true,
	[Enum.KeyCode.KeypadEnter] = true,
	[Enum.KeyCode.E] = true,
	[Enum.KeyCode.ButtonA] = true,
}

-- Une touche déjà prise par Roblox (le E de l'invite Parler, Échap pour le menu) ne compte pas :
-- sinon le E qui ouvre la conversation ferait aussi sauter l'écriture de la première ligne. Pendant
-- une scène, les commandes et les invites sont coupées : Espace, Entrée, E et A restent libres.
local function touche(entree: InputObject, traite: boolean)
	if traite or UserInputService:GetFocusedTextBox() then
		return
	end
	local k = entree.KeyCode
	if codexOuvert then
		if k == Enum.KeyCode.Escape or k == Enum.KeyCode.C or k == Enum.KeyCode.ButtonB then
			Dialogue.fermerCodex()
		end
	elseif parle then
		local n = CHIFFRES[k]
		if n and choix then
			choisirAuClavier(n)
		elseif AVANCER[k] and choix == nil then
			avancer()
		end
	elseif k == Enum.KeyCode.C and phase ~= "rencontre" then
		Dialogue.ouvrirCodex()
	end
end

---------------------------------------------------------------------------
-- Démarrer
---------------------------------------------------------------------------

function Dialogue.demarrer(o: Options)
	options = o
	racine = Instance.new("Frame")
	racine.Name = "Recit"
	racine.BackgroundTransparency = 1
	racine.Size = UDim2.fromScale(1, 1)
	racine.Parent = o.ecran
	local echelle = H.echelle(racine)

	construireHud()
	construireDialogue()
	construireCarte()
	construireCitation()
	construireCodex()
	construireAnneau()

	-- La quête sous la barre de Roblox (la marge du haut est en vrais pixels, l'échelle la divise).
	local function placerHud()
		local marge = GuiService:GetGuiInset().Y + 10
		hud.Position = UDim2.fromOffset(16, marge / echelle.Scale)
	end
	echelle:GetPropertyChangedSignal("Scale"):Connect(placerHud)
	placerHud()

	tapEcran.Activated:Connect(avancer)
	boutonCodex.Activated:Connect(function()
		sonner("clic")
		Dialogue.ouvrirCodex()
	end)
	codex.Activated:Connect(function()
		Dialogue.fermerCodex()
	end)
	UserInputService.InputBegan:Connect(touche)

	task.spawn(suivreLesGens)
	reseau:GetAttributeChangedSignal("Phase"):Connect(function()
		appliquerPhase(reseau:GetAttribute("Phase"))
	end)
	appliquerPhase(reseau:GetAttribute("Phase"))
	task.spawn(veiller)
end

-- Pour Main : une scène est-elle à l'écran ?
function Dialogue.occupe(): boolean
	return parle or codexOuvert
end

-- Pour la mini-carte : la quête en cours (une clé de Recit.OBJECTIFS), ou rien.
function Dialogue.objectif(): string?
	return objectifId
end

return Dialogue
