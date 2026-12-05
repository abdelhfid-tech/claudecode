--!strict
-- L'habillage de l'interface, celui des jeux Roblox populaires et de la démo web
-- (demo/index.html) : panneaux indigo à trait sombre épais, boutons en dégradé avec un relief qui
-- s'enfonce, plaque rouge pour les noms, or pour ce qui compte, feuillet crème pour le codex et la
-- citation. Polices : Fredoka One pour les titres et les boutons, Nunito pour ce qu'on lit.
-- Les couleurs restent celles du camp andalou : nuit indigo, or, brique, sable.

local Habillage = {}

Habillage.TRAIT = Color3.fromRGB(23, 15, 46)
Habillage.NUIT = Color3.fromRGB(14, 16, 28)
Habillage.INDIGO = Color3.fromRGB(45, 40, 120)
Habillage.INDIGO_CLAIR = Color3.fromRGB(78, 82, 196)
Habillage.INDIGO_SOMBRE = Color3.fromRGB(27, 21, 56)
Habillage.OR = Color3.fromRGB(255, 196, 92)
Habillage.OR_CLAIR = Color3.fromRGB(255, 224, 138)
Habillage.OR_SOMBRE = Color3.fromRGB(242, 161, 42)
Habillage.BRIQUE = Color3.fromRGB(229, 107, 79)
Habillage.BRIQUE_SOMBRE = Color3.fromRGB(164, 54, 35)
Habillage.VERT = Color3.fromRGB(110, 214, 120)
Habillage.VERT_SOMBRE = Color3.fromRGB(46, 150, 80)
Habillage.SABLE = Color3.fromRGB(236, 222, 190)
Habillage.CREME = Color3.fromRGB(255, 246, 220)
Habillage.CREME_SOMBRE = Color3.fromRGB(236, 222, 184)
Habillage.ENCRE = Color3.fromRGB(58, 36, 24)
Habillage.BLANC = Color3.new(1, 1, 1)

local FREDOKA = "rbxasset://fonts/families/FredokaOne.json"
local NUNITO = "rbxasset://fonts/families/Nunito.json"
Habillage.TITRE = Font.new(FREDOKA, Enum.FontWeight.Regular, Enum.FontStyle.Normal)
Habillage.LECTURE = Font.new(NUNITO, Enum.FontWeight.Bold, Enum.FontStyle.Normal)
Habillage.LECTURE_GRASSE = Font.new(NUNITO, Enum.FontWeight.ExtraBold, Enum.FontStyle.Normal)
Habillage.LECTURE_ITALIQUE = Font.new(NUNITO, Enum.FontWeight.Bold, Enum.FontStyle.Italic)

-- Teintes de bouton : haut et bas du dégradé, texte.
export type Teinte = { haut: Color3, bas: Color3, texte: Color3, contour: boolean }
Habillage.TEINTES = {
	or_ = { haut = Habillage.OR_CLAIR, bas = Habillage.OR_SOMBRE, texte = Habillage.TRAIT, contour = false },
	indigo = { haut = Habillage.INDIGO_CLAIR, bas = Habillage.INDIGO, texte = Habillage.BLANC, contour = true },
	brique = { haut = Habillage.BRIQUE, bas = Habillage.BRIQUE_SOMBRE, texte = Habillage.BLANC, contour = true },
	vert = { haut = Habillage.VERT, bas = Habillage.VERT_SOMBRE, texte = Habillage.BLANC, contour = true },
	creme = { haut = Habillage.CREME, bas = Habillage.CREME_SOMBRE, texte = Habillage.ENCRE, contour = false },
} :: { [string]: Teinte }

function Habillage.coins(objet: GuiObject, rayon: number?): UICorner
	local c = Instance.new("UICorner")
	c.CornerRadius = UDim.new(0, rayon or 14)
	c.Parent = objet
	return c
end

function Habillage.trait(objet: Instance, epaisseur: number?, couleur: Color3?): UIStroke
	local s = Instance.new("UIStroke")
	s.Thickness = epaisseur or 3
	s.Color = couleur or Habillage.TRAIT
	-- Sur un texte, Border trace le bord du cadre et non les lettres (voir contourTexte).
	s.ApplyStrokeMode = Enum.ApplyStrokeMode.Border
	s.LineJoinMode = Enum.LineJoinMode.Round
	s.Parent = objet
	return s
end

-- Le contour sombre des lettres, comme dans les jeux Roblox : lisible sur n'importe quel fond.
function Habillage.contourTexte(objet: TextLabel | TextButton, epaisseur: number?)
	local s = Instance.new("UIStroke")
	s.Thickness = epaisseur or 2
	s.Color = Habillage.TRAIT
	s.ApplyStrokeMode = Enum.ApplyStrokeMode.Contextual
	s.LineJoinMode = Enum.LineJoinMode.Round
	s.Parent = objet
end

function Habillage.degrade(objet: GuiObject, haut: Color3, bas: Color3): UIGradient
	objet.BackgroundColor3 = Color3.new(1, 1, 1)
	local g = Instance.new("UIGradient")
	g.Color = ColorSequence.new(haut, bas)
	g.Rotation = 90
	g.Parent = objet
	return g
end

function Habillage.marges(objet: GuiObject, gauche: number, droite: number, haut: number, bas: number)
	local m = Instance.new("UIPadding")
	m.PaddingLeft = UDim.new(0, gauche)
	m.PaddingRight = UDim.new(0, droite)
	m.PaddingTop = UDim.new(0, haut)
	m.PaddingBottom = UDim.new(0, bas)
	m.Parent = objet
end

-- Un texte : Fredoka (titre) ou Nunito (lecture), taille fixe, hauteur qui suit le texte.
function Habillage.texte(nom: string, parent: Instance, police: Font, taille: number, couleur: Color3?): TextLabel
	local l = Instance.new("TextLabel")
	l.Name = nom
	l.BackgroundTransparency = 1
	l.FontFace = police
	l.TextSize = taille
	l.TextColor3 = couleur or Habillage.BLANC
	l.TextWrapped = true
	l.TextXAlignment = Enum.TextXAlignment.Left
	l.TextYAlignment = Enum.TextYAlignment.Top
	l.RichText = false
	l.Text = ""
	l.Parent = parent
	return l
end

-- Un panneau indigo : dégradé, trait sombre épais, coins ronds, et l'ombre portée dessous (un
-- second cadre sombre qui dépasse de 5 pixels, comme le relief des boutons). Avec auto, la hauteur
-- suit le contenu du cadre « Fond ».
function Habillage.panneau(nom: string, parent: Instance, rayon: number?, auto: boolean?): Frame
	local ombre = Instance.new("Frame")
	ombre.Name = nom
	ombre.BackgroundColor3 = Habillage.TRAIT
	ombre.BorderSizePixel = 0
	ombre.Parent = parent
	Habillage.coins(ombre, rayon or 18)

	local f = Instance.new("Frame")
	f.Name = "Fond"
	f.Size = UDim2.new(1, 0, 1, -5)
	f.BorderSizePixel = 0
	f.Parent = ombre
	if auto then
		ombre.AutomaticSize = Enum.AutomaticSize.Y
		f.Size = UDim2.new(1, 0, 0, 0)
		f.AutomaticSize = Enum.AutomaticSize.Y
		local bas = Instance.new("UIPadding")
		bas.PaddingBottom = UDim.new(0, 5)
		bas.Parent = ombre
	end
	Habillage.coins(f, rayon or 18)
	Habillage.degrade(f, Habillage.INDIGO_CLAIR:Lerp(Habillage.INDIGO, 0.55), Habillage.INDIGO_SOMBRE)
	Habillage.trait(f, 3)

	-- Le filet d'or du haut, rappel de la bande de zellige de la démo.
	local filet = Instance.new("Frame")
	filet.Name = "Filet"
	filet.AnchorPoint = Vector2.new(0.5, 0)
	filet.Position = UDim2.new(0.5, 0, 0, 7)
	filet.Size = UDim2.new(1, -28, 0, 3)
	filet.BackgroundColor3 = Habillage.OR
	filet.BackgroundTransparency = 0.25
	filet.BorderSizePixel = 0
	filet.Parent = f
	Habillage.coins(filet, 2)
	return ombre
end

-- Le contenu d'un panneau se pose dans son cadre « Fond ».
function Habillage.fond(panneau: Frame): Frame
	return panneau:FindFirstChild("Fond") :: Frame
end

-- Un feuillet crème (codex, citation) : trait sombre, filet d'or à l'intérieur.
function Habillage.feuillet(nom: string, parent: Instance): Frame
	local f = Instance.new("Frame")
	f.Name = nom
	f.BorderSizePixel = 0
	f.Parent = parent
	Habillage.coins(f, 16)
	Habillage.degrade(f, Habillage.CREME, Habillage.CREME_SOMBRE)
	Habillage.trait(f, 3)
	return f
end

-- Un bouton à la Roblox : dégradé, trait sombre, relief de 5 pixels qui s'enfonce quand on appuie.
-- Le texte est un enfant « Texte » ; Activated reste celui du bouton.
function Habillage.bouton(nom: string, texte: string, teinte: string, parent: Instance, taille: number?): TextButton
	local t = Habillage.TEINTES[teinte] or Habillage.TEINTES.indigo
	local b = Instance.new("TextButton")
	b.Name = nom
	b.Text = ""
	b.AutoButtonColor = false
	b.BackgroundColor3 = Habillage.TRAIT
	b.BorderSizePixel = 0
	b.Parent = parent
	Habillage.coins(b, 14)

	local face = Instance.new("Frame")
	face.Name = "Face"
	face.Size = UDim2.new(1, 0, 1, -5)
	face.BorderSizePixel = 0
	face.Parent = b
	Habillage.coins(face, 14)
	Habillage.degrade(face, t.haut, t.bas)
	Habillage.trait(face, 3)

	local l = Habillage.texte("Texte", face, Habillage.TITRE, taille or 20, t.texte)
	l.Size = UDim2.fromScale(1, 1)
	l.TextXAlignment = Enum.TextXAlignment.Center
	l.TextYAlignment = Enum.TextYAlignment.Center
	l.TextWrapped = true
	l.Text = texte
	Habillage.marges(l, 10, 10, 2, 2)
	if t.contour then
		Habillage.contourTexte(l, 2)
	end

	-- Le relief : la face descend de 4 pixels quand on appuie.
	local function enfoncer(oui: boolean)
		face.Position = UDim2.fromOffset(0, if oui then 4 else 0)
	end
	b.MouseButton1Down:Connect(function()
		enfoncer(true)
	end)
	b.MouseButton1Up:Connect(function()
		enfoncer(false)
	end)
	b.MouseLeave:Connect(function()
		enfoncer(false)
	end)
	return b
end

function Habillage.texteBouton(b: TextButton): TextLabel
	return (b :: any).Face.Texte :: TextLabel
end

function Habillage.teinter(b: TextButton, teinte: string)
	local t = Habillage.TEINTES[teinte] or Habillage.TEINTES.indigo
	local face = (b :: any).Face :: Frame
	local g = face:FindFirstChildOfClass("UIGradient")
	if g then
		g.Color = ColorSequence.new(t.haut, t.bas)
	end
	local l = Habillage.texteBouton(b)
	l.TextColor3 = t.texte
	local s = l:FindFirstChildOfClass("UIStroke")
	if s then
		s.Enabled = t.contour
	end
end

-- Une pastille rouge (nombre de nouveautés), en haut à droite d'un bouton.
function Habillage.pastille(parent: GuiObject): TextLabel
	local p = Habillage.texte("Pastille", parent, Habillage.TITRE, 15, Habillage.BLANC)
	p.AnchorPoint = Vector2.new(0.5, 0.5)
	p.Position = UDim2.new(1, -4, 0, 2)
	p.Size = UDim2.fromOffset(26, 26)
	p.BackgroundTransparency = 0
	p.BackgroundColor3 = Color3.fromRGB(230, 58, 58)
	p.TextXAlignment = Enum.TextXAlignment.Center
	p.TextYAlignment = Enum.TextYAlignment.Center
	p.ZIndex = 3
	p.Visible = false
	Habillage.coins(p, 13)
	Habillage.trait(p, 2.5)
	return p
end

-- Une échelle pour tout l'écran : l'interface est dessinée pour 1180 × 740 (la démo sur
-- ordinateur) et se réduit sur téléphone, sans jamais descendre sous 0,62.
function Habillage.echelle(racine: Frame): UIScale
	local echelle = Instance.new("UIScale")
	echelle.Parent = racine
	local camera = workspace.CurrentCamera
	local function maj()
		local vp = camera.ViewportSize
		local s = math.clamp(math.min(vp.X / 1000, vp.Y / 640), 0.62, 1.2)
		echelle.Scale = s
		-- Le cadre racine couvre l'écran une fois réduit ou agrandi.
		racine.Size = UDim2.fromScale(1 / s, 1 / s)
	end
	camera:GetPropertyChangedSignal("ViewportSize"):Connect(maj)
	maj()
	return echelle
end

return Habillage
