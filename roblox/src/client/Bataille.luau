-- Le combat au tour par tour, côté joueur : la vue sur la ligne des témoins, les commandes, la
-- frise des tours, les barres des chimères, et tout ce qui se voit quand un coup porte.
--
-- Le serveur fait tourner le combat (src/server/Rencontre.luau) ; ce module ne fait que montrer
-- les événements qu'il reçoit, au rythme de Config.DUREES, et envoyer le choix du joueur.
--
-- Quatre commandes, toutes visibles d'un coup (une leçon du jeu web : pas de menu caché) :
--   Frapper : on court jusqu'à la chimère et on frappe du fer. Sur une faille, un voile tombe.
--   Vertus : on reste à sa place, l'épée dressée ; une lumière naît à sa pointe et choisit la
--     vertu (Courage, Patience ou Savoir), puis file en rayon vers la chimère.
--   Garde : coups reçus divisés par deux jusqu'au prochain tour, et +1 Niyya.
--   Fuite : on quitte le combat ; les autres continuent.
--   Élan : dépense 1 à 3 Niyya pour frapper autant de fois en plus.
-- Clavier : 1 à 4, et Q pour l'Élan. Manette : la sélection des boutons, et Y pour l'Élan.
-- On change de cible en touchant (ou cliquant) une chimère.

local ContextActionService = game:GetService("ContextActionService")
local GuiService = game:GetService("GuiService")
local Players = game:GetService("Players")
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local RunService = game:GetService("RunService")
local TweenService = game:GetService("TweenService")
local UserInputService = game:GetService("UserInputService")

local Isnad = ReplicatedStorage:WaitForChild("Isnad")
local Combat = require(Isnad:WaitForChild("Combat"))
local Config = require(Isnad:WaitForChild("Config"))

local reseau = ReplicatedStorage:WaitForChild("IsnadReseau")
local evCombat = reseau:WaitForChild("Combat") :: RemoteEvent
local evCommande = reseau:WaitForChild("Commande") :: RemoteEvent

local Bataille = {}

local joueur = Players.LocalPlayer
local moi = "h" .. tostring(joueur.UserId)

local SABLE = Color3.fromRGB(236, 222, 190)
local NUIT = Color3.fromRGB(14, 16, 28)
local OR = Color3.fromRGB(255, 196, 92)
local ROUGE = Color3.fromRGB(255, 122, 92)

-- Les polices de l'habillage (src/client/Habillage.luau) : Fredoka One pour les titres et les
-- boutons, Nunito pour ce qu'on lit.
local NUNITO = "rbxasset://fonts/families/Nunito.json"
local POLICE_REPLIQUE = Font.new(NUNITO, Enum.FontWeight.ExtraBold, Enum.FontStyle.Italic)
local POLICE_RECIT = Font.new(NUNITO, Enum.FontWeight.Bold, Enum.FontStyle.Normal)
local POLICE_GRASSE = Font.new("rbxasset://fonts/families/FredokaOne.json")
local TRAIT = Color3.fromRGB(23, 15, 46)

-- Les couleurs des coups, celles du jeu web.
local COULEURS: { [string]: Color3 } = {
	fer = Color3.fromRGB(201, 206, 214),
	shajaa = Color3.fromRGB(255, 122, 92),
	sabr = Color3.fromRGB(127, 214, 154),
	ilm = Color3.fromRGB(196, 155, 255),
	garde = SABLE,
	vertu = Color3.fromRGB(255, 226, 154),
	fuite = Color3.fromRGB(138, 143, 156),
}
local TEINTES_TEMOINS = {
	Color3.fromRGB(255, 196, 92),
	Color3.fromRGB(120, 200, 255),
	Color3.fromRGB(255, 140, 180),
	Color3.fromRGB(160, 230, 140),
}

-- Le cadre : derrière la ligne des témoins, un peu sur la droite, les chimères en face.
local VUE_COMBAT = CFrame.lookAt(Vector3.new(12, 9, -40), Vector3.new(-1, 8.5, -68))

type Options = {
	t: (string) -> string,
	ecran: ScreenGui,
	devoiler: () -> (),
	raconter: ({ string }) -> (),
	course: any?,
	sons: any?, -- le module Sons : jouer(nom)
	masquer: { GuiObject },
}

local t: (string) -> string = function(cle)
	return cle
end
local options: Options

local function sonner(nom: string)
	if options and options.sons then
		options.sons.jouer(nom)
	end
end

---------------------------------------------------------------------------
-- État de l'écran
---------------------------------------------------------------------------

local dansLeCombat = false -- vrai si je suis l'un des témoins
local vue: { [string]: any }? = nil
local monTour = false
local elan = 0
local cible: string? = nil
local aidesVues: { [string]: boolean } = {}
local file: { { [string]: any } } = {}
local lecteurOccupe = false

---------------------------------------------------------------------------
-- Petits outils d'interface
---------------------------------------------------------------------------

local function arrondir(objet: GuiObject, rayon: UDim)
	local coin = Instance.new("UICorner")
	coin.CornerRadius = rayon
	coin.Parent = objet
end

-- Un texte : Fredoka par défaut, Nunito pour une petite note ; un contour sombre, comme dans les
-- jeux Roblox, pour qu'il se lise sur n'importe quel fond.
local function texte(nom: string, parent: Instance, police: Enum.Font?): TextLabel
	local l = Instance.new("TextLabel")
	l.Name = nom
	l.BackgroundTransparency = 1
	l.FontFace = if police then POLICE_RECIT else POLICE_GRASSE
	l.TextColor3 = SABLE
	l.TextScaled = true
	l.Text = ""
	l.Parent = parent
	local contour = Instance.new("UIStroke")
	contour.Thickness = 1.5
	contour.Color = TRAIT
	contour.ApplyStrokeMode = Enum.ApplyStrokeMode.Contextual
	contour.Parent = l
	return l
end

local function cadre(nom: string, parent: Instance, couleur: Color3, transparence: number): Frame
	local f = Instance.new("Frame")
	f.Name = nom
	f.BackgroundColor3 = couleur
	f.BackgroundTransparency = transparence
	f.BorderSizePixel = 0
	f.Parent = parent
	return f
end

local function barre(parent: Instance, couleur: Color3): (Frame, Frame)
	local fond = cadre("Barre", parent, NUIT, 0.2)
	arrondir(fond, UDim.new(1, 0))
	local plein = cadre("Plein", fond, couleur, 0)
	plein.Size = UDim2.fromScale(1, 1)
	arrondir(plein, UDim.new(1, 0))
	return fond, plein
end

local function remplir(plein: Frame, part: number)
	TweenService:Create(plein, TweenInfo.new(0.35, Enum.EasingStyle.Quad), {
		Size = UDim2.fromScale(math.clamp(part, 0, 1), 1),
	}):Play()
end

local function idTemoin(id: string): number?
	return tonumber(string.sub(id, 2))
end

local function personnageDe(id: string): Model?
	local userId = idTemoin(id)
	local p = userId and Players:GetPlayerByUserId(userId)
	return p and p.Character or nil
end

local function racineDe(id: string): BasePart?
	local personnage = personnageDe(id)
	return personnage and personnage:FindFirstChild("HumanoidRootPart") :: BasePart? or nil
end

local function corpsDe(id: string): BasePart?
	local dossier = workspace:FindFirstChild("IsnadChimeres")
	if not dossier then
		return nil
	end
	for _, enfant in dossier:GetChildren() do
		if enfant:GetAttribute("Chimere") == id and enfant:IsA("BasePart") then
			return enfant
		end
	end
	return nil
end

local function positionDe(id: string): Vector3?
	local c = corpsDe(id)
	if c then
		return c.Position
	end
	local r = racineDe(id)
	return r and r.Position + Vector3.new(0, 1.5, 0) or nil
end

local function definitionDe(id: string): Combat.Definition?
	for defId, d in Combat.DEFINITIONS do
		if string.sub(id, 1, #defId) == defId then
			return d
		end
	end
	return nil
end

-- La couleur d'une chimère vient de sa teinte ; celle d'un témoin, de sa place dans la ligne.
local function couleurDe(id: string): Color3
	local d = definitionDe(id)
	if d then
		return Color3.fromHSV(d.teinte / 360, 0.7, 1)
	end
	local rang = 1
	if vue then
		for i, h in (vue :: any).heros do
			if h.id == id then
				rang = i
			end
		end
	end
	return TEINTES_TEMOINS[((rang - 1) % #TEINTES_TEMOINS) + 1]
end

---------------------------------------------------------------------------
-- L'écran de combat
---------------------------------------------------------------------------

local ecran: ScreenGui
local echelle: UIScale
local frise: Frame
local bandeau: TextLabel
local aide: TextLabel
local panneau: Frame
local ligneNiyya: Frame
local pipsNiyya: { Frame } = {}
local boutonElan: TextButton
local boutons: { [string]: TextButton } = {}
local equipe: Frame
local lignesEquipe: { [string]: { cadre: Frame, plein: Frame, etat: TextLabel } } = {}

local clavier = UserInputService.KeyboardEnabled and not UserInputService.TouchEnabled

local function construireEcran()
	ecran = Instance.new("ScreenGui")
	ecran.Name = "IsnadCombat"
	ecran.ResetOnSpawn = false
	ecran.IgnoreGuiInset = true
	ecran.ZIndexBehavior = Enum.ZIndexBehavior.Sibling
	ecran.Enabled = false
	ecran.Parent = joueur:WaitForChild("PlayerGui")

	-- Sur un petit écran (téléphone tenu en largeur), tout rétrécit un peu.
	echelle = Instance.new("UIScale")
	echelle.Parent = ecran
	local function ajuster()
		local camera = workspace.CurrentCamera
		local hauteur = camera and camera.ViewportSize.Y or 720
		echelle.Scale = math.clamp(hauteur / 620, 0.62, 1)
	end
	ajuster()
	if workspace.CurrentCamera then
		workspace.CurrentCamera:GetPropertyChangedSignal("ViewportSize"):Connect(ajuster)
	end

	-- La frise : en haut, au centre. Le tour en cours, puis les six suivants.
	frise = cadre("Frise", ecran, NUIT, 1)
	frise.AnchorPoint = Vector2.new(0.5, 0)
	frise.Position = UDim2.new(0.5, 0, 0, 62)
	frise.Size = UDim2.fromOffset(400, 54)
	local rangee = Instance.new("UIListLayout")
	rangee.FillDirection = Enum.FillDirection.Horizontal
	rangee.HorizontalAlignment = Enum.HorizontalAlignment.Center
	rangee.VerticalAlignment = Enum.VerticalAlignment.Center
	rangee.Padding = UDim.new(0, 6)
	rangee.SortOrder = Enum.SortOrder.LayoutOrder
	rangee.Parent = frise

	-- Le bandeau : ce que fait la chimère, ce qu'elle dit, à qui c'est le tour.
	bandeau = texte("Bandeau", ecran)
	bandeau.AnchorPoint = Vector2.new(0.5, 0)
	bandeau.Position = UDim2.new(0.5, 0, 0, 188)
	bandeau.Size = UDim2.new(0.6, 0, 0, 34)
	bandeau.TextStrokeTransparency = 0.4
	bandeau.TextTransparency = 1
	bandeau.TextStrokeColor3 = NUIT

	-- Les commandes : en bas à droite, sous le pouce.
	panneau = cadre("Commandes", ecran, NUIT, 1)
	panneau.AnchorPoint = Vector2.new(1, 1)
	panneau.Position = UDim2.new(1, -20, 1, -20)
	panneau.Size = UDim2.fromOffset(230, (#Combat.ACTIONS + 1) * 52)
	local colonne = Instance.new("UIListLayout")
	colonne.Padding = UDim.new(0, 6)
	colonne.SortOrder = Enum.SortOrder.LayoutOrder
	colonne.VerticalAlignment = Enum.VerticalAlignment.Bottom
	colonne.Parent = panneau

	ligneNiyya = cadre("Niyya", panneau, NUIT, 0.35)
	ligneNiyya.Size = UDim2.new(1, 0, 0, 46)
	ligneNiyya.LayoutOrder = 0
	arrondir(ligneNiyya, UDim.new(0, 10))
	local nomNiyya = texte("Nom", ligneNiyya)
	nomNiyya.Position = UDim2.fromOffset(10, 6)
	nomNiyya.Size = UDim2.fromOffset(52, 16)
	nomNiyya.TextXAlignment = Enum.TextXAlignment.Left
	nomNiyya.Text = t("nom_niyya")
	for i = 1, Combat.NIYYA_MAX do
		local pip = cadre("Pip" .. i, ligneNiyya, OR, 0.8)
		pip.Position = UDim2.fromOffset(10 + (i - 1) * 16, 26)
		pip.Size = UDim2.fromOffset(12, 12)
		arrondir(pip, UDim.new(1, 0))
		pipsNiyya[i] = pip
	end
	boutonElan = Instance.new("TextButton")
	boutonElan.Name = "Elan"
	boutonElan.AnchorPoint = Vector2.new(1, 0.5)
	boutonElan.Position = UDim2.new(1, -6, 0.5, 0)
	boutonElan.Size = UDim2.fromOffset(110, 36)
	boutonElan.BackgroundColor3 = OR
	boutonElan.TextColor3 = NUIT
	boutonElan.FontFace = POLICE_GRASSE
	boutonElan.TextScaled = true
	boutonElan.Parent = ligneNiyya
	arrondir(boutonElan, UDim.new(0, 8))

	for rang, action in Combat.ACTIONS do
		local b = Instance.new("TextButton")
		b.Name = action
		b.LayoutOrder = rang
		b.Size = UDim2.new(1, 0, 0, 44)
		b.BackgroundColor3 = NUIT
		b.BackgroundTransparency = 0.15
		b.AutoButtonColor = true
		b.Text = ""
		b.Parent = panneau
		arrondir(b, UDim.new(0, 10))
		local trait = cadre("Couleur", b, COULEURS[action], 0)
		trait.Position = UDim2.fromOffset(8, 8)
		trait.Size = UDim2.fromOffset(8, 28)
		arrondir(trait, UDim.new(1, 0))
		if action == "vertu" then
			-- Les trois vertus que la lumière peut choisir.
			trait.BackgroundColor3 = Color3.new(1, 1, 1)
			local degrade = Instance.new("UIGradient")
			degrade.Rotation = 90
			degrade.Color = ColorSequence.new({
				ColorSequenceKeypoint.new(0, COULEURS.shajaa),
				ColorSequenceKeypoint.new(0.5, COULEURS.sabr),
				ColorSequenceKeypoint.new(1, COULEURS.ilm),
			})
			degrade.Parent = trait
		end
		local nom = texte("Nom", b)
		nom.Position = UDim2.fromOffset(26, 8)
		nom.Size = UDim2.new(1, -96, 0, 28)
		nom.TextXAlignment = Enum.TextXAlignment.Left
		local note = texte("Note", b, Enum.Font.Gotham)
		note.AnchorPoint = Vector2.new(1, 0)
		note.Position = UDim2.new(1, -10, 0, 12)
		note.Size = UDim2.fromOffset(64, 20)
		note.TextXAlignment = Enum.TextXAlignment.Right
		note.TextColor3 = OR
		local contour = Instance.new("UIStroke")
		contour.Name = "Faille"
		contour.Color = OR
		contour.Thickness = 2
		contour.Enabled = false
		contour.ApplyStrokeMode = Enum.ApplyStrokeMode.Border
		contour.Parent = b
		boutons[action] = b
	end

	-- L'aide du moment, juste au-dessus des commandes.
	aide = texte("Aide", ecran)
	aide.FontFace = POLICE_RECIT
	aide.AnchorPoint = Vector2.new(1, 1)
	aide.Position = UDim2.new(1, -20, 1, -(20 + (#Combat.ACTIONS + 1) * 52 + 8))
	aide.Size = UDim2.fromOffset(300, 44)
	aide.TextWrapped = true
	aide.TextXAlignment = Enum.TextXAlignment.Right
	aide.TextColor3 = OR
	aide.TextStrokeTransparency = 0.4
	aide.TextStrokeColor3 = NUIT
	aide.Visible = false

	-- L'équipe : en bas à gauche, chaque témoin et sa Constance (le joystick est coupé en combat).
	equipe = cadre("Equipe", ecran, NUIT, 1)
	equipe.AnchorPoint = Vector2.new(0, 1)
	equipe.Position = UDim2.new(0, 20, 1, -20)
	equipe.Size = UDim2.fromOffset(250, 4 * 44)
	local pile = Instance.new("UIListLayout")
	pile.Padding = UDim.new(0, 6)
	pile.SortOrder = Enum.SortOrder.LayoutOrder
	pile.VerticalAlignment = Enum.VerticalAlignment.Bottom
	pile.Parent = equipe
end

-- Les répliques des chimères s'écrivent en italique, sans guillemets : ce ne sont pas des citations.
local jetonBandeau = 0
local function montrerBandeau(message: string, couleur: Color3?, italique: boolean?)
	jetonBandeau += 1
	local jeton = jetonBandeau
	bandeau.Text = message
	bandeau.TextColor3 = couleur or SABLE
	bandeau.FontFace = if italique then POLICE_REPLIQUE else POLICE_GRASSE
	bandeau.TextTransparency = 0
	task.delay(2.4, function()
		if jeton == jetonBandeau then
			TweenService:Create(bandeau, TweenInfo.new(0.5), { TextTransparency = 1 }):Play()
		end
	end)
end

local function montrerAide(cle: string)
	if aidesVues[cle] then
		return
	end
	aidesVues[cle] = true
	aide.Text = t(cle)
	aide.Visible = true
	task.delay(6, function()
		if aide.Text == t(cle) then
			aide.Visible = false
		end
	end)
end

---------------------------------------------------------------------------
-- Ce qui flotte au-dessus des têtes
---------------------------------------------------------------------------

local function flotter(id: string, message: string, couleur: Color3, grand: boolean?)
	local position = positionDe(id)
	if not position then
		return
	end
	local ancre = Instance.new("Part")
	ancre.Anchored = true
	ancre.CanCollide = false
	ancre.CanQuery = false
	ancre.CanTouch = false
	ancre.Transparency = 1
	ancre.Size = Vector3.new(0.2, 0.2, 0.2)
	ancre.Position = position + Vector3.new((math.random() - 0.5) * 1.5, 2.5, 0)
	ancre.Parent = workspace

	local panneauFlottant = Instance.new("BillboardGui")
	panneauFlottant.Size = UDim2.fromOffset(if grand then 200 else 160, if grand then 56 else 36)
	panneauFlottant.AlwaysOnTop = true
	panneauFlottant.LightInfluence = 0
	panneauFlottant.Adornee = ancre
	panneauFlottant.Parent = ancre
	local l = texte("Texte", panneauFlottant)
	l.Size = UDim2.fromScale(1, 1)
	l.Text = message
	l.TextColor3 = couleur
	l.TextStrokeTransparency = 0.2
	l.TextStrokeColor3 = NUIT

	TweenService:Create(ancre, TweenInfo.new(0.9, Enum.EasingStyle.Quad), { Position = ancre.Position + Vector3.new(0, 2.5, 0) }):Play()
	task.delay(0.5, function()
		TweenService:Create(l, TweenInfo.new(0.4), { TextTransparency = 1, TextStrokeTransparency = 1 }):Play()
	end)
	task.delay(1, function()
		ancre:Destroy()
	end)
end

-- Une boule de lumière qui file de a vers b.
local function trait(depuis: Vector3, vers: Vector3, couleur: Color3, duree: number, taille: number)
	local boule = Instance.new("Part")
	boule.Shape = Enum.PartType.Ball
	boule.Size = Vector3.new(taille, taille, taille)
	boule.Material = Enum.Material.Neon
	boule.Color = couleur
	boule.Anchored = true
	boule.CanCollide = false
	boule.CanQuery = false
	boule.CanTouch = false
	boule.CastShadow = false
	boule.Position = depuis
	local a0 = Instance.new("Attachment")
	a0.Position = Vector3.new(0, taille / 3, 0)
	a0.Parent = boule
	local a1 = Instance.new("Attachment")
	a1.Position = Vector3.new(0, -taille / 3, 0)
	a1.Parent = boule
	local sillage = Instance.new("Trail")
	sillage.Attachment0 = a0
	sillage.Attachment1 = a1
	sillage.Color = ColorSequence.new(couleur)
	sillage.LightEmission = 1
	sillage.Lifetime = 0.25
	sillage.Transparency = NumberSequence.new(0.2, 1)
	sillage.Parent = boule
	boule.Parent = workspace
	TweenService:Create(boule, TweenInfo.new(duree, Enum.EasingStyle.Quad, Enum.EasingDirection.In), { Position = vers }):Play()
	task.delay(duree + 0.25, function()
		boule:Destroy()
	end)
end

-- Le témoin court jusqu'à sa cible, frappe, puis revient à sa place. Seulement à l'écran de
-- chacun : le serveur le tient immobile dans la ligne, et chaque client joue la même course.
local places: { [string]: CFrame } = {} -- la place dans la ligne de ceux qui en sont partis
local pistesCourse: { [Model]: AnimationTrack } = setmetatable({}, { __mode = "k" }) :: any

-- L'animation de course du personnage lui-même (son pack d'animations s'il en a un).
local function pisteCourse(id: string): AnimationTrack?
	local personnage = personnageDe(id)
	if not personnage then
		return nil
	end
	local deja = pistesCourse[personnage]
	if deja then
		return deja
	end
	local humanoide = personnage:FindFirstChildOfClass("Humanoid")
	local animateur = humanoide and humanoide:FindFirstChildOfClass("Animator")
	local animate = personnage:FindFirstChild("Animate")
	local dossier = animate and animate:FindFirstChild("run")
	local animation = dossier and dossier:FindFirstChildOfClass("Animation")
	if not animateur or not animation then
		return nil
	end
	local ok, piste = pcall(function()
		return (animateur :: Animator):LoadAnimation(animation :: Animation)
	end)
	if not ok or not piste then
		return nil
	end
	piste.Priority = Enum.AnimationPriority.Action
	pistesCourse[personnage] = piste
	return piste
end

local function courirJusque(id: string, but: CFrame, duree: number, final: CFrame?)
	local r = racineDe(id)
	if not r then
		return
	end
	local piste = pisteCourse(id)
	if piste then
		piste:Play(0.1, 1, 1.3)
	end
	local course = TweenService:Create(r, TweenInfo.new(duree, Enum.EasingStyle.Sine, Enum.EasingDirection.InOut), { CFrame = but })
	course.Completed:Connect(function(etat)
		if piste then
			piste:Stop(0.15)
		end
		if final and etat == Enum.PlaybackState.Completed then
			r.CFrame = final
		end
	end)
	course:Play()
end

-- On s'arrête à portée de coup, devant la chimère (plus loin du Mirage, plus large).
local function courirVers(id: string, idCible: string)
	local r = racineDe(id)
	local c = corpsDe(idCible)
	if not r or not c then
		return
	end
	local origine = places[id] or r.CFrame
	places[id] = origine
	local depart = r.Position
	local direction = Vector3.new(c.Position.X - depart.X, 0, c.Position.Z - depart.Z)
	if direction.Magnitude < 0.1 then
		return
	end
	local d = definitionDe(idCible)
	local arret = math.max(0, direction.Magnitude - (if d and not d.sbire then 6 else 4))
	local position = Vector3.new(depart.X, origine.Y, depart.Z) + direction.Unit * arret
	courirJusque(id, CFrame.lookAt(position, position + direction.Unit), Config.DUREES.frappe * 0.85)
end

local function revenirTous()
	for id, origine in places do
		places[id] = nil
		local r = racineDe(id)
		if r then
			local retour = Vector3.new(origine.X - r.Position.X, 0, origine.Z - r.Position.Z)
			if retour.Magnitude > 0.1 then
				courirJusque(id, CFrame.lookAt(origine.Position, origine.Position + retour.Unit), 0.45, origine)
			else
				r.CFrame = origine
			end
		end
	end
end

-- Le coup d'épée : le bras se lève, puis taille vers la chimère, et la lame s'éclaire de la
-- couleur du coup. L'épaule tourne autour de l'axe droite-gauche du torse, ce qui vaut pour R15
-- comme pour R6 ; seulement à l'écran de chacun.
local FER = Color3.fromRGB(201, 206, 214) -- comme Monde.COULEUR_FER, côté serveur
local epaulesOrigine: { [Motor6D]: CFrame } = setmetatable({}, { __mode = "k" }) :: any

local function epauleDe(id: string): Motor6D?
	local personnage = personnageDe(id)
	if not personnage then
		return nil
	end
	local bras = personnage:FindFirstChild("RightUpperArm")
	local epaule = bras and bras:FindFirstChild("RightShoulder")
	if not epaule then
		local torse = personnage:FindFirstChild("Torso")
		epaule = torse and torse:FindFirstChild("Right Shoulder")
	end
	return if epaule and epaule:IsA("Motor6D") then epaule else nil
end

local function tailler(id: string, couleur: Color3)
	local epaule = epauleDe(id)
	if epaule then
		local origine = epaulesOrigine[epaule] or epaule.C0
		epaulesOrigine[epaule] = origine
		local function leve(angle: number): CFrame
			return CFrame.new(origine.Position) * CFrame.Angles(angle, 0, 0) * origine.Rotation
		end
		local monte = TweenService:Create(epaule, TweenInfo.new(0.1, Enum.EasingStyle.Quad, Enum.EasingDirection.Out), { C0 = leve(2.6) })
		monte.Completed:Connect(function(etat)
			if etat ~= Enum.PlaybackState.Completed then
				return
			end
			local descend = TweenService:Create(epaule, TweenInfo.new(0.13, Enum.EasingStyle.Quad, Enum.EasingDirection.In), { C0 = leve(0.3) })
			descend.Completed:Connect(function(etat2)
				if etat2 == Enum.PlaybackState.Completed then
					TweenService:Create(epaule, TweenInfo.new(0.2), { C0 = origine }):Play()
				end
			end)
			descend:Play()
		end)
		monte:Play()
	end
	local personnage = personnageDe(id)
	local epee = personnage and personnage:FindFirstChild("IsnadEpee")
	local lame = epee and epee:FindFirstChild("Lame")
	if lame and lame:IsA("BasePart") then
		lame.Color = couleur
		lame.Material = Enum.Material.Neon
		task.delay(0.35, function()
			if lame.Parent then
				lame.Color = FER
				lame.Material = Enum.Material.Metal
			end
		end)
	end
end

-- Les vertus : le bras tendu devant soi, l'épée se dresse vers le ciel, et une lumière naît à sa
-- pointe ; elle lancera un rayon à chaque coup (voir « coup »), puis s'éteindra (baisserTous).
local orbes: { [string]: BasePart } = {}

local function lameDe(id: string): BasePart?
	local personnage = personnageDe(id)
	local epee = personnage and personnage:FindFirstChild("IsnadEpee")
	local lame = epee and epee:FindFirstChild("Lame")
	return if lame and lame:IsA("BasePart") then lame else nil
end

local function luire(id: string, couleur: Color3, duree: number)
	local lame = lameDe(id)
	if not lame then
		return
	end
	lame.Color = couleur
	lame.Material = Enum.Material.Neon
	local jeton = (lame:GetAttribute("Lueur") or 0) + 1
	lame:SetAttribute("Lueur", jeton)
	task.delay(duree, function()
		if lame.Parent and lame:GetAttribute("Lueur") == jeton then
			lame.Color = FER
			lame.Material = Enum.Material.Metal
		end
	end)
end

local function invoquer(id: string, couleur: Color3, coups: number)
	local epaule = epauleDe(id)
	if epaule then
		local origine = epaulesOrigine[epaule] or epaule.C0
		epaulesOrigine[epaule] = origine
		local dresse = CFrame.new(origine.Position) * CFrame.Angles(math.rad(90), 0, 0) * origine.Rotation
		TweenService:Create(epaule, TweenInfo.new(0.25, Enum.EasingStyle.Quad, Enum.EasingDirection.Out), { C0 = dresse }):Play()
	end
	local ancienne = orbes[id]
	if ancienne then
		ancienne:Destroy()
	end
	local orbe = Instance.new("Part")
	orbe.Name = "IsnadLumiere"
	orbe.Shape = Enum.PartType.Ball
	orbe.Size = Vector3.new(0.3, 0.3, 0.3)
	orbe.Material = Enum.Material.Neon
	orbe.Color = couleur
	orbe.Transparency = 0.15
	orbe.CanCollide = false
	orbe.CanQuery = false
	orbe.CanTouch = false
	orbe.CastShadow = false
	orbe.Massless = true
	local lumiere = Instance.new("PointLight")
	lumiere.Color = couleur
	lumiere.Range = 16
	lumiere.Brightness = 2.5
	lumiere.Parent = orbe
	-- À la pointe de la lame, qui suit l'épaule ; sans épée, au-dessus de la tête.
	local lame = lameDe(id)
	local r = racineDe(id)
	if lame then
		local soudure = Instance.new("Weld")
		soudure.Part0 = lame
		soudure.Part1 = orbe
		soudure.C0 = CFrame.new(0, 0, -lame.Size.Z / 2 - 0.9)
		soudure.Parent = orbe
		orbe.CFrame = lame.CFrame * soudure.C0
	elseif r then
		orbe.Anchored = true
		orbe.Position = r.Position + Vector3.new(0, 6, 0)
	else
		return
	end
	orbe.Parent = workspace
	orbes[id] = orbe
	TweenService:Create(orbe, TweenInfo.new(0.45, Enum.EasingStyle.Back, Enum.EasingDirection.Out), { Size = Vector3.new(2.2, 2.2, 2.2) }):Play()
	luire(id, couleur, Config.DUREES.frappe + coups * Config.DUREES.coup + 0.3)
end

-- Un rayon de la lumière vers la chimère ; la lumière bat au moment où il part.
local function rayonner(id: string, vers: Vector3, couleur: Color3)
	local orbe = orbes[id]
	local depart = if orbe then orbe.Position else nil
	if not depart then
		local p = positionDe(id)
		depart = p and p + Vector3.new(0, 3, 0)
	end
	if not depart then
		return
	end
	trait(depart, vers, couleur, 0.26, 1.5)
	if orbe then
		orbe.Size = Vector3.new(3.2, 3.2, 3.2)
		TweenService:Create(orbe, TweenInfo.new(0.3), { Size = Vector3.new(2.2, 2.2, 2.2) }):Play()
	end
end

-- Après les coups : les épées se baissent, les lumières s'éteignent.
local function baisserTous()
	for epaule, origine in epaulesOrigine do
		if epaule.Parent and epaule.C0 ~= origine then
			TweenService:Create(epaule, TweenInfo.new(0.25), { C0 = origine }):Play()
		end
	end
	for id, orbe in orbes do
		orbes[id] = nil
		TweenService:Create(orbe, TweenInfo.new(0.3), { Size = Vector3.new(0.2, 0.2, 0.2), Transparency = 1 }):Play()
		task.delay(0.35, function()
			orbe:Destroy()
		end)
	end
end

-- La Fuite : le témoin fait demi-tour et court se mettre à l'abri, loin derrière la ligne. Le
-- serveur l'y pose ensuite pour de bon (Rencontre : eloigner), au même endroit.
local function fuir(id: string, puis: (() -> ())?)
	local r = racineDe(id)
	if not r then
		if puis then
			puis()
		end
		return
	end
	local origine = places[id] or r.CFrame
	places[id] = nil
	local but = origine.Position + Vector3.new(0, 0, Config.RECUL_FUITE)
	courirJusque(id, CFrame.lookAt(but, but + Vector3.new(0, 0, 1)), Config.DUREES.fuite * 0.8, CFrame.lookAt(but, but - Vector3.new(0, 0, 1)))
	if puis then
		task.delay(Config.DUREES.fuite * 0.8 + 0.05, puis)
	end
end

-- Le coup : un pas vif vers la chimère, puis retour.
local function elancer(id: string, vers: Vector3)
	local r = racineDe(id)
	if not r then
		return
	end
	local origine = r.CFrame
	local direction = Vector3.new(vers.X - origine.X, 0, vers.Z - origine.Z)
	if direction.Magnitude < 0.1 then
		return
	end
	local avant = origine + direction.Unit * 1.5
	local aller = TweenService:Create(r, TweenInfo.new(0.1, Enum.EasingStyle.Quad), { CFrame = avant })
	aller:Play()
	aller.Completed:Connect(function()
		TweenService:Create(r, TweenInfo.new(0.18, Enum.EasingStyle.Quad), { CFrame = origine }):Play()
	end)
end

local function eclat(id: string, couleur: Color3)
	local personnage = personnageDe(id) or corpsDe(id)
	if not personnage then
		return
	end
	local h = Instance.new("Highlight")
	h.FillColor = couleur
	h.FillTransparency = 0.35
	h.OutlineTransparency = 1
	h.DepthMode = Enum.HighlightDepthMode.Occluded
	h.Parent = personnage
	TweenService:Create(h, TweenInfo.new(0.35), { FillTransparency = 1 }):Play()
	task.delay(0.4, function()
		h:Destroy()
	end)
end

-- La vue tremble au DÉVOILÉ, sauf si le joueur a demandé moins d'animations à Roblox.
local secousse = 0
local function secouer(force: number)
	local ok, reduit = pcall(function()
		return GuiService.ReducedMotionEnabled
	end)
	if ok and reduit == true then
		return
	end
	secousse = math.max(secousse, force)
end

-- Des étincelles blanches, comme dans le jeu web (26 au DÉVOILÉ).
local function etincelles(id: string, nombre: number)
	local c = corpsDe(id)
	if not c then
		return
	end
	local e = Instance.new("ParticleEmitter")
	e.Texture = "rbxasset://textures/particles/sparkles_main.dds"
	e.Rate = 0
	e.Lifetime = NumberRange.new(0.6, 1)
	e.Speed = NumberRange.new(10, 22)
	e.SpreadAngle = Vector2.new(180, 180)
	e.Acceleration = Vector3.new(0, -20, 0)
	e.Size = NumberSequence.new(0.6, 0)
	e.LightEmission = 1
	e.Color = ColorSequence.new(Color3.new(1, 1, 1))
	e.Parent = c
	e:Emit(nombre)
	task.delay(1.2, function()
		e:Destroy()
	end)
end

---------------------------------------------------------------------------
-- Les voiles et les barres des chimères
---------------------------------------------------------------------------

type Etiquette = { panneau: BillboardGui, plein: Frame, voiles: Frame, failles: Frame }
local etiquettes: { [string]: Etiquette } = {}

local function coques(corps: BasePart): { BasePart }
	local liste = {}
	for _, enfant in corps:GetChildren() do
		if enfant:IsA("BasePart") and string.sub(enfant.Name, 1, 5) == "Voile" then
			table.insert(liste, enfant)
		end
	end
	table.sort(liste, function(a, b)
		return a.Name > b.Name -- de l'extérieur vers l'intérieur
	end)
	return liste
end

-- Montre exactement n voiles autour de la chimère ; éclate ceux qui tombent.
local function montrerVoiles(id: string, n: number)
	local c = corpsDe(id)
	if not c then
		return
	end
	local liste = coques(c)
	for i, coque in liste do
		local garder = i > #liste - n
		local visible = coque.Transparency < 0.9
		if garder and not visible then
			coque.Transparency = 1
			TweenService:Create(coque, TweenInfo.new(0.5), { Transparency = 0.1 }):Play()
		elseif not garder and visible then
			local taille = coque.Size
			TweenService:Create(coque, TweenInfo.new(0.35, Enum.EasingStyle.Quad), { Transparency = 1, Size = taille * 1.5 }):Play()
			task.delay(0.4, function()
				coque.Size = taille
			end)
		end
	end
end

local function etiqueter(corps: Instance)
	if not corps:IsA("BasePart") then
		return
	end
	local id = corps:GetAttribute("Chimere")
	local d = if type(id) == "string" then definitionDe(id) else nil
	if not d or etiquettes[id] then
		return
	end
	local panneauChimere = Instance.new("BillboardGui")
	panneauChimere.Name = "Etiquette"
	panneauChimere.Size = UDim2.fromOffset(200, 62)
	panneauChimere.StudsOffset = Vector3.new(0, if d.sbire then 3.4 else 6.4, 0)
	panneauChimere.AlwaysOnTop = true
	panneauChimere.MaxDistance = 140
	panneauChimere.LightInfluence = 0
	panneauChimere.Adornee = corps

	local nom = texte("Nom", panneauChimere)
	nom.FontFace = POLICE_RECIT
	nom.Size = UDim2.new(1, 0, 0, 22)
	nom.Text = t(d.nom)
	nom.TextStrokeTransparency = 0.4
	nom.TextStrokeColor3 = NUIT

	local fond, plein = barre(panneauChimere, Color3.fromHSV(d.teinte / 360, 0.6, 1))
	fond.Position = UDim2.new(0.1, 0, 0, 26)
	fond.Size = UDim2.new(0.8, 0, 0, 8)

	-- Les voiles : un losange par voile. Les failles : une pastille par faille, grise tant
	-- qu'on ne l'a pas trouvée, de la couleur du coup ensuite.
	local rangee = cadre("Voiles", panneauChimere, NUIT, 1)
	rangee.Position = UDim2.new(0.1, 0, 0, 40)
	rangee.Size = UDim2.new(0.4, 0, 0, 16)
	local l1 = Instance.new("UIListLayout")
	l1.FillDirection = Enum.FillDirection.Horizontal
	l1.Padding = UDim.new(0, 4)
	l1.Parent = rangee
	local failles = cadre("Failles", panneauChimere, NUIT, 1)
	failles.Position = UDim2.new(0.5, 0, 0, 40)
	failles.Size = UDim2.new(0.4, 0, 0, 16)
	local l2 = Instance.new("UIListLayout")
	l2.FillDirection = Enum.FillDirection.Horizontal
	l2.HorizontalAlignment = Enum.HorizontalAlignment.Right
	l2.Padding = UDim.new(0, 4)
	l2.Parent = failles

	panneauChimere.Parent = corps
	etiquettes[id] = { panneau = panneauChimere, plein = plein, voiles = rangee, failles = failles }
end

local function majEtiquette(c: { [string]: any })
	local e = etiquettes[c.id]
	if not e then
		local corps = corpsDe(c.id)
		if corps then
			etiqueter(corps)
			e = etiquettes[c.id]
		end
	end
	if not e then
		return
	end
	remplir(e.plein, c.constance / c.max)
	for _, enfant in e.voiles:GetChildren() do
		if enfant:IsA("Frame") then
			enfant:Destroy()
		end
	end
	for i = 1, c.voilesMax do
		local losange = cadre("Voile", e.voiles, if i <= c.voiles then SABLE else NUIT, if i <= c.voiles then 0 else 0.5)
		losange.Size = UDim2.fromOffset(11, 11)
		losange.Rotation = 45
	end
	for _, enfant in e.failles:GetChildren() do
		if enfant:IsA("Frame") then
			enfant:Destroy()
		end
	end
	for _, element in c.failles do
		local connue = element ~= "?"
		local pastille = cadre("Faille", e.failles, if connue then COULEURS[element] else Color3.fromRGB(90, 90, 100), 0)
		pastille.Size = UDim2.fromOffset(14, 14)
		arrondir(pastille, UDim.new(1, 0))
		if not connue then
			local q = texte("Q", pastille)
			q.Size = UDim2.fromScale(1, 1)
			q.Text = "?"
		end
	end
end

---------------------------------------------------------------------------
-- La frise, l'équipe, les commandes
---------------------------------------------------------------------------

local portraits: { [number]: string } = {}
local function portrait(userId: number): string?
	if portraits[userId] then
		return portraits[userId]
	end
	local ok, image = pcall(function()
		return Players:GetUserThumbnailAsync(userId, Enum.ThumbnailType.HeadShot, Enum.ThumbnailSize.Size48x48)
	end)
	if ok then
		portraits[userId] = image
		return image
	end
	return nil
end

local function icone(parent: Instance, id: string, taille: number, rang: number): Frame
	local rond = cadre("Icone", parent, couleurDe(id), 0)
	rond.Size = UDim2.fromOffset(taille, taille)
	rond.LayoutOrder = rang
	arrondir(rond, UDim.new(1, 0))
	local userId = idTemoin(id)
	if userId and string.sub(id, 1, 1) == "h" then
		local image = portrait(userId)
		if image then
			local img = Instance.new("ImageLabel")
			img.BackgroundTransparency = 1
			img.Size = UDim2.fromScale(1, 1)
			img.Image = image
			img.Parent = rond
			arrondir(img, UDim.new(1, 0))
		end
		if id == moi then
			local contour = Instance.new("UIStroke")
			contour.Color = OR
			contour.Thickness = 2
			contour.Parent = rond
		end
	end
	return rond
end

local function majFrise(v: { [string]: any })
	for _, enfant in frise:GetChildren() do
		if enfant:IsA("Frame") then
			enfant:Destroy()
		end
	end
	if v.actif then
		local actuel = icone(frise, v.actif, 50, 0)
		local contour = actuel:FindFirstChildOfClass("UIStroke") or Instance.new("UIStroke")
		contour.Color = OR
		contour.Thickness = 3
		contour.Parent = actuel
	end
	for i, id in v.frise do
		local petite = icone(frise, id, 34, i)
		petite.BackgroundTransparency = 0.15
	end
end

local function majEquipe(v: { [string]: any })
	local presents: { [string]: boolean } = {}
	for rang, h in v.heros do
		presents[h.id] = true
		local ligne = lignesEquipe[h.id]
		if not ligne then
			local c = cadre(h.id, equipe, NUIT, 0.3)
			c.Size = UDim2.new(1, 0, 0, 38)
			arrondir(c, UDim.new(0, 10))
			local ic = icone(c, h.id, 30, 0)
			ic.Position = UDim2.fromOffset(4, 4)
			local fond, plein = barre(c, couleurDe(h.id))
			fond.Position = UDim2.fromOffset(42, 8)
			fond.Size = UDim2.new(1, -52, 0, 10)
			local etat = texte("Etat", c, Enum.Font.Gotham)
			etat.Position = UDim2.fromOffset(42, 21)
			etat.Size = UDim2.new(1, -52, 0, 14)
			etat.TextXAlignment = Enum.TextXAlignment.Left
			ligne = { cadre = c, plein = plein, etat = etat }
			lignesEquipe[h.id] = ligne
		end
		assert(ligne)
		ligne.cadre.LayoutOrder = rang
		remplir(ligne.plein, h.constance / h.max)
		local mots = { t("nom_constance") .. " " .. h.constance }
		if h.assis then
			table.insert(mots, t("statut_assis"))
		elseif h.enGarde then
			table.insert(mots, t("statut_garde"))
		end
		ligne.etat.Text = table.concat(mots, " · ")
	end
	for id, ligne in lignesEquipe do
		if not presents[id] then
			ligne.cadre:Destroy()
			lignesEquipe[id] = nil
		end
	end
end

local function mesDonnees(): { [string]: any }?
	if not vue then
		return nil
	end
	for _, h in (vue :: any).heros do
		if h.id == moi then
			return h
		end
	end
	return nil
end

local function chimereVue(id: string?): { [string]: any }?
	if not vue or not id then
		return nil
	end
	for _, c in (vue :: any).chimeres do
		if c.id == id and not c.dissipee then
			return c
		end
	end
	return nil
end

-- La cible par défaut, comme le serveur : la sienne, sinon la plus avancée.
local function cibleParDefaut(): string?
	if not vue then
		return nil
	end
	local meilleure = nil
	for _, c in (vue :: any).chimeres do
		if not c.dissipee then
			if c.vise == moi then
				return c.id
			end
			if meilleure == nil or c.voiles < meilleure.voiles or (c.voiles == meilleure.voiles and c.constance < meilleure.constance) then
				meilleure = c
			end
		end
	end
	return meilleure and meilleure.id or nil
end

local marque: Highlight? = nil
local function marquerCible()
	if marque then
		marque:Destroy()
		marque = nil
	end
	if not monTour or not cible then
		return
	end
	local corps = corpsDe(cible)
	if corps then
		local h = Instance.new("Highlight")
		h.Name = "Cible"
		h.FillTransparency = 1
		h.OutlineColor = OR
		h.DepthMode = Enum.HighlightDepthMode.AlwaysOnTop
		h.Parent = corps
		marque = h
	end
end

local function majCommandes()
	local mien = mesDonnees()
	local niyya = mien and mien.niyya or 0
	elan = math.clamp(elan, 0, math.min(Combat.ELAN_MAX, niyya))
	for i, pip in pipsNiyya do
		pip.BackgroundTransparency = if i <= niyya - elan then 0 elseif i <= niyya then 0.45 else 0.85
	end
	boutonElan.Text = t("bouton_elan") .. (if elan > 0 then " ×" .. (1 + elan) else "") .. (if clavier then " (Q)" else "")
	boutonElan.AutoButtonColor = monTour and niyya > 0
	boutonElan.BackgroundTransparency = if monTour and niyya > 0 then 0 else 0.6

	if not chimereVue(cible) then
		cible = cibleParDefaut()
	end
	local c = chimereVue(cible)
	for rang, action in Combat.ACTIONS do
		local b = boutons[action]
		local nom = b:FindFirstChild("Nom") :: TextLabel
		local note = b:FindFirstChild("Note") :: TextLabel
		local contour = b:FindFirstChild("Faille") :: UIStroke
		nom.Text = t("bouton_" .. action)
		-- Frapper : sa faille est connue, ou le fer a manqué. Vertus : une vertu a trouvé la faille,
		-- ou les trois ont manqué. Garde et Fuite ne visent personne.
		local frappe = action == "fer" or action == "vertu"
		local elements = if action == "vertu" then Combat.VERTUS else { action }
		local connue, essayee = false, frappe and c ~= nil
		if frappe and c then
			for _, el in elements do
				if table.find(c.failles, el) then
					connue = true
				end
				if not table.find(c.essayees, el) then
					essayee = false
				end
			end
		end
		contour.Enabled = monTour and connue
		note.Text = if frappe and elan > 0
			then "×" .. (1 + elan)
			elseif connue then t("statut_faille")
			elseif essayee then "×"
			elseif clavier then tostring(rang)
			else ""
		note.TextColor3 = if essayee and not connue then Color3.fromRGB(150, 150, 160) else OR
		nom.TextTransparency = if essayee and not connue then 0.45 else 0
		b.AutoButtonColor = monTour
		b.BackgroundTransparency = if monTour then 0.1 else 0.55
	end
	panneau.Visible = dansLeCombat
	ligneNiyya.Visible = dansLeCombat
	marquerCible()
end

local function appliquerVue(v: { [string]: any })
	vue = v
	for _, c in v.chimeres do
		if not c.dissipee then
			majEtiquette(c)
		end
	end
	majFrise(v)
	majEquipe(v)
	majCommandes()
end

-- Élan : 0 → 1 → 2 → 3 → 0, sans dépasser la Niyya disponible.
local function cyclerElan()
	local mien = mesDonnees()
	if not monTour or not mien or mien.niyya <= 0 then
		return
	end
	elan = (elan + 1) % (math.min(Combat.ELAN_MAX, mien.niyya) + 1)
	majCommandes()
end

local function choisir(action: string)
	if not monTour then
		return
	end
	monTour = false
	evCommande:FireServer(action, cible, if action == "garde" or action == "fuite" then 0 else elan)
	sonner("clic")
	elan = 0
	aide.Visible = false
	majCommandes()
end

---------------------------------------------------------------------------
-- Les événements, un par un
---------------------------------------------------------------------------

local function jouerEvenement(ev: { [string]: any })
	local d = Config.DUREES
	if ev.type == "tour" then
		if vue then
			(vue :: any).actif = ev.acteur
			majFrise(vue :: any)
		end
	elseif ev.type == "frappe" then
		-- Le fer : la course jusqu'à la chimère. Les vertus : la lumière, qui a choisi la vertu
		-- (son nom s'affiche au-dessus du témoin).
		local couleur = COULEURS[ev.element] or SABLE
		if ev.action == "vertu" then
			invoquer(ev.acteur, couleur, ev.coups or 1)
			sonner("lumiere")
		else
			courirVers(ev.acteur, ev.cible)
			sonner("course")
		end
		flotter(ev.acteur, t("bouton_" .. ev.element), couleur)
	elseif ev.type == "coup" then
		local depuis, vers = positionDe(ev.acteur), positionDe(ev.cible)
		local couleur = COULEURS[ev.element] or SABLE
		local lumiere = ev.element ~= "fer"
		if depuis and vers then
			if lumiere then
				rayonner(ev.acteur, vers, couleur)
			else
				elancer(ev.acteur, vers)
				tailler(ev.acteur, couleur)
				trait(depuis, vers, couleur, 0.16, 0.7)
			end
		end
		sonner(if lumiere then "rayon" else "taille")
		task.delay(if lumiere then 0.26 else 0.16, function()
			sonner(if ev.voile == "devoile" then "devoile" elseif ev.faille then "faille" else "touche")
			eclat(ev.cible, Color3.new(1, 1, 1))
			flotter(ev.cible, (if ev.faille then t("statut_faille") .. " " else "") .. tostring(ev.degats), if ev.faille then OR else SABLE, ev.faille)
			local c = chimereVue(ev.cible)
			if c then
				c.constance = ev.constance
				c.voiles = ev.voiles
				majEtiquette(c)
			end
			if ev.voile then
				montrerVoiles(ev.cible, ev.voiles)
			end
			if ev.voile == "devoile" then
				options.devoiler()
				etincelles(ev.cible, 26)
				secouer(0.6)
			elseif ev.voile == "ote" then
				flotter(ev.cible, t("statut_voile"), SABLE)
				secouer(0.15)
			end
		end)
	elseif ev.type == "dissipee" then
		sonner("dissipe")
		local e = etiquettes[ev.acteur]
		if e then
			e.panneau:Destroy()
			etiquettes[ev.acteur] = nil
		end
	elseif ev.type == "garde" then
		sonner("garde")
		flotter(ev.acteur, t("statut_garde"), SABLE)
		eclat(ev.acteur, SABLE)
	elseif ev.type == "competence" then
		sonner("attaque")
		montrerBandeau(t(ev.nom), couleurDe(ev.acteur))
		local depuis, vers = positionDe(ev.acteur), positionDe(ev.cible)
		if depuis and vers then
			trait(depuis, vers, couleurDe(ev.acteur), 0.3, 1.2)
		end
		task.delay(0.3, function()
			eclat(ev.cible, ROUGE)
			flotter(ev.cible, tostring(ev.degats), ROUGE)
			sonner("touche")
			if ev.cible == moi then
				secouer(0.25)
			end
		end)
	elseif ev.type == "recul" then
		flotter(ev.acteur, t("statut_retarde"), SABLE)
	elseif ev.type == "assis" then
		flotter(ev.acteur, t("statut_assis"), ROUGE)
		if ev.acteur == moi then
			local personnage = joueur.Character
			local humanoide = personnage and personnage:FindFirstChildOfClass("Humanoid")
			if humanoide then
				humanoide.Sit = true
			end
		end
	elseif ev.type == "releve" then
		flotter(ev.acteur, t("statut_releve"), SABLE)
		if ev.acteur == moi then
			local personnage = joueur.Character
			local humanoide = personnage and personnage:FindFirstChildOfClass("Humanoid")
			if humanoide then
				humanoide.Sit = false
			end
		end
	elseif ev.type == "revoile" then
		flotter(ev.acteur, t("statut_revoile"), SABLE)
		montrerVoiles(ev.acteur, ev.voiles)
	elseif ev.type == "vague" then
		revenirTous()
		baisserTous()
		sonner("surgir")
		options.raconter({ "legende_mirage" })
	elseif ev.type == "fuite" then
		flotter(ev.acteur, t("statut_fuite"), SABLE)
		sonner("fuite")
		if ev.acteur == moi and dansLeCombat then
			-- Mon écran me rend la main dès que j'ai couru à l'abri ; les autres continuent.
			fuir(ev.acteur, Bataille.quitter)
		else
			fuir(ev.acteur)
		end
	end
	task.wait((d[ev.type] or 0) + (if ev.type == "coup" and ev.voile == "devoile" then d.devoile else 0))
end

local function lire()
	if lecteurOccupe then
		return
	end
	lecteurOccupe = true
	while #file > 0 do
		local message = table.remove(file, 1) :: { [string]: any }
		if message.genre == "evenements" then
			local donnees = message.donnees
			monTour = false
			for _, ev in donnees.evenements do
				jouerEvenement(ev)
			end
			revenirTous()
			baisserTous()
			appliquerVue(donnees.vue)
			if dansLeCombat then
				if donnees.attente == joueur.UserId then
					monTour = true
					cible = if chimereVue(cible) then cible else cibleParDefaut()
					montrerBandeau(t("statut_a_toi"), OR)
					sonner("atoi")
					montrerAide("aide_combat")
					local mien = mesDonnees()
					if mien and mien.niyya >= 2 then
						montrerAide("aide_elan")
					end
					majCommandes()
					if GuiService:IsTenFootInterface() or UserInputService.GamepadEnabled then
						GuiService.SelectedObject = boutons.fer
					end
				elseif donnees.attente then
					montrerBandeau(t("statut_compagnon"), SABLE)
				end
			end
		elseif message.genre == "fin" then
			Bataille.quitter()
		end
	end
	lecteurOccupe = false
end

---------------------------------------------------------------------------
-- Entrer dans le combat et en sortir
---------------------------------------------------------------------------

local controles: any = nil
local function commandesDeMarche(actives: boolean)
	if controles == nil then
		local ok, module = pcall(function()
			return require(joueur:WaitForChild("PlayerScripts"):WaitForChild("PlayerModule") :: ModuleScript)
		end)
		if ok and module then
			controles = (module :: any):GetControls()
		end
	end
	if controles then
		if actives then
			controles:Enable()
		else
			controles:Disable()
		end
	end
	if options.course then
		options.course.suspendre(not actives)
	end
end

local connexionCamera: RBXScriptConnection? = nil
local function cadrer()
	local camera = workspace.CurrentCamera
	if not camera then
		return
	end
	camera.CameraType = Enum.CameraType.Scriptable
	camera.CFrame = VUE_COMBAT
	if connexionCamera then
		connexionCamera:Disconnect()
	end
	connexionCamera = RunService.RenderStepped:Connect(function(dt)
		local decalage = Vector3.zero
		if secousse > 0 then
			secousse = math.max(0, secousse - dt)
			local f = secousse * 1.2
			decalage = Vector3.new((math.random() - 0.5) * f, (math.random() - 0.5) * f, 0)
		end
		camera.CFrame = VUE_COMBAT * CFrame.new(decalage)
	end)
end

local function decadrer()
	if connexionCamera then
		connexionCamera:Disconnect()
		connexionCamera = nil
	end
	local camera = workspace.CurrentCamera
	if camera then
		camera.CameraType = Enum.CameraType.Custom
		local personnage = joueur.Character
		local humanoide = personnage and personnage:FindFirstChildOfClass("Humanoid")
		if humanoide then
			camera.CameraSubject = humanoide
		end
	end
end

local function lierTouches()
	local touches = {
		[Enum.KeyCode.One] = Combat.ACTIONS[1],
		[Enum.KeyCode.Two] = Combat.ACTIONS[2],
		[Enum.KeyCode.Three] = Combat.ACTIONS[3],
		[Enum.KeyCode.Four] = Combat.ACTIONS[4],
	}
	ContextActionService:BindAction("IsnadCombat", function(_, etat, entree)
		if etat ~= Enum.UserInputState.Begin then
			return Enum.ContextActionResult.Pass
		end
		if entree.KeyCode == Enum.KeyCode.Q or entree.KeyCode == Enum.KeyCode.ButtonY then
			cyclerElan()
		else
			local action = touches[entree.KeyCode]
			if action then
				choisir(action)
			end
		end
		return Enum.ContextActionResult.Sink
	end, false, Enum.KeyCode.One, Enum.KeyCode.Two, Enum.KeyCode.Three, Enum.KeyCode.Four, Enum.KeyCode.Q, Enum.KeyCode.ButtonY)
end

function Bataille.entrer(donnees: { [string]: any })
	vue = donnees.vue
	dansLeCombat = false
	for _, h in donnees.vue.heros do
		if h.id == moi then
			dansLeCombat = true
		end
	end
	elan = 0
	cible = nil
	monTour = false
	appliquerVue(donnees.vue)
	if not dansLeCombat then
		return
	end
	ecran.Enabled = true
	for _, objet in options.masquer do
		objet.Visible = false
	end
	commandesDeMarche(false)
	cadrer()
	lierTouches()
	task.delay(1.2, function()
		montrerBandeau(t(donnees.replique), SABLE, true)
	end)
end

function Bataille.quitter()
	local etaitDedans = dansLeCombat
	dansLeCombat = false
	monTour = false
	vue = nil
	-- Les épaules reprennent leur position, et ceux qui étaient en pleine course leur place,
	-- avant d'être libérés.
	for epaule, origine in epaulesOrigine do
		epaulesOrigine[epaule] = nil
		epaule.C0 = origine
	end
	for id, orbe in orbes do
		orbes[id] = nil
		orbe:Destroy()
	end
	for id, origine in places do
		places[id] = nil
		local r = racineDe(id)
		if r then
			r.CFrame = origine
		end
	end
	if marque then
		marque:Destroy()
		marque = nil
	end
	for id, e in etiquettes do
		e.panneau:Destroy()
		etiquettes[id] = nil
	end
	for id, ligne in lignesEquipe do
		ligne.cadre:Destroy()
		lignesEquipe[id] = nil
	end
	if not etaitDedans then
		return
	end
	ecran.Enabled = false
	for _, objet in options.masquer do
		objet.Visible = true
	end
	ContextActionService:UnbindAction("IsnadCombat")
	decadrer()
	commandesDeMarche(true)
	local personnage = joueur.Character
	local humanoide = personnage and personnage:FindFirstChildOfClass("Humanoid")
	if humanoide and humanoide.Sit then
		humanoide.Sit = false
	end
end

function Bataille.demarrer(o: Options)
	options = o
	t = o.t
	construireEcran()

	for action, b in boutons do
		b.Activated:Connect(function()
			choisir(action)
		end)
	end
	boutonElan.Activated:Connect(cyclerElan)

	-- Toucher ou cliquer une chimère pour la viser.
	UserInputService.InputBegan:Connect(function(entree, traite)
		if traite or not monTour then
			return
		end
		if entree.UserInputType ~= Enum.UserInputType.MouseButton1 and entree.UserInputType ~= Enum.UserInputType.Touch then
			return
		end
		local camera = workspace.CurrentCamera
		local dossier = workspace:FindFirstChild("IsnadChimeres")
		if not camera or not dossier then
			return
		end
		local rayon = camera:ScreenPointToRay(entree.Position.X, entree.Position.Y)
		local parametres = RaycastParams.new()
		parametres.FilterType = Enum.RaycastFilterType.Include
		parametres.FilterDescendantsInstances = { dossier }
		local touche = workspace:Raycast(rayon.Origin, rayon.Direction * 300, parametres)
		local id = touche and touche.Instance:GetAttribute("Chimere")
		if type(id) == "string" and chimereVue(id) then
			cible = id
			majCommandes()
		end
	end)

	-- Les chimères qui surgissent reçoivent leur étiquette (pour les témoins comme pour ceux
	-- qui regardent), et le Mirage dit sa réplique en arrivant.
	task.spawn(function()
		local dossier = workspace:WaitForChild("IsnadChimeres", 30)
		if not dossier then
			return
		end
		for _, corps in dossier:GetChildren() do
			etiqueter(corps)
		end
		dossier.ChildAdded:Connect(function(corps)
			etiqueter(corps)
			local c = chimereVue(corps:GetAttribute("Chimere"))
			if c then
				majEtiquette(c)
			end
			local id = corps:GetAttribute("Chimere")
			local d = if type(id) == "string" then definitionDe(id) else nil
			if d and not d.sbire and dansLeCombat then
				montrerBandeau(t(d.replique), SABLE, true)
				local nombre = 0
				for _, autre in dossier:GetChildren() do
					if autre:GetAttribute("Chimere") then
						nombre += 1
					end
				end
				if nombre > 1 then
					montrerAide("aide_cible")
				end
			end
		end)
	end)

	evCombat.OnClientEvent:Connect(function(genre: string, donnees: any)
		if genre == "debut" then
			Bataille.entrer(donnees)
			if #donnees.vue.chimeres > 1 and dansLeCombat then
				task.delay(4, montrerAide, "aide_cible")
			end
		else
			table.insert(file, { genre = genre, donnees = donnees })
			task.spawn(lire)
		end
	end)
end

return Bataille
