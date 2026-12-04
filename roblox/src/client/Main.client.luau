-- ISNAD sur Roblox, tranche d'essai : ce que voit et touche le joueur.
-- Légendes en machine à écrire, gros bouton « Éclairer », éclair DÉVOILÉ, invitation d'un ami,
-- écran d'attente pendant le départ de la caravane, course (module Course). Aucune discussion libre.

local Players = game:GetService("Players")
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local RunService = game:GetService("RunService")
local TweenService = game:GetService("TweenService")
local ContextActionService = game:GetService("ContextActionService")
local SocialService = game:GetService("SocialService")
local StarterGui = game:GetService("StarterGui")
local TextChatService = game:GetService("TextChatService")
local LocalizationService = game:GetService("LocalizationService")
local UserInputService = game:GetService("UserInputService")

local Isnad = ReplicatedStorage:WaitForChild("Isnad")
local Textes = require(Isnad:WaitForChild("Textes"))
local Caravane = require(Isnad:WaitForChild("Caravane"))
local Config = require(Isnad:WaitForChild("Config"))

local reseau = ReplicatedStorage:WaitForChild("IsnadReseau")
local evEclairer = reseau:WaitForChild("Eclairer") :: RemoteEvent
local evRecommencer = reseau:WaitForChild("Recommencer") :: RemoteEvent
local evMoment = reseau:WaitForChild("Moment") :: RemoteEvent
local evCaravane = reseau:WaitForChild("Caravane") :: RemoteEvent

local joueur = Players.LocalPlayer
local langue = Textes.langue(LocalizationService.RobloxLocaleId)

local function t(cle: string): string
	return Textes.get(langue, cle)
end

local SABLE = Color3.fromRGB(236, 222, 190)
local NUIT = Color3.fromRGB(14, 16, 28)
local OR = Color3.fromRGB(255, 196, 92)

---------------------------------------------------------------------------
-- 1. Pas de discussion libre, pas de menus inutiles
---------------------------------------------------------------------------

pcall(function()
	local fenetre = TextChatService:FindFirstChildOfClass("ChatWindowConfiguration")
	if fenetre then
		fenetre.Enabled = false
	end
	local saisie = TextChatService:FindFirstChildOfClass("ChatInputBarConfiguration")
	if saisie then
		saisie.Enabled = false
	end
end)

for _, genre in { Enum.CoreGuiType.Chat, Enum.CoreGuiType.EmotesMenu, Enum.CoreGuiType.Backpack } do
	pcall(function()
		StarterGui:SetCoreGuiEnabled(genre, false)
	end)
end

---------------------------------------------------------------------------
-- 2. L'écran
---------------------------------------------------------------------------

local ecran = Instance.new("ScreenGui")
ecran.Name = "Isnad"
ecran.ResetOnSpawn = false
ecran.IgnoreGuiInset = true
ecran.ZIndexBehavior = Enum.ZIndexBehavior.Sibling
ecran.Parent = joueur:WaitForChild("PlayerGui")

local function arrondir(objet: GuiObject, rayon: UDim)
	local coin = Instance.new("UICorner")
	coin.CornerRadius = rayon
	coin.Parent = objet
end

local function borner(objet: GuiObject, mini: Vector2, maxi: Vector2)
	local bornes = Instance.new("UISizeConstraint")
	bornes.MinSize = mini
	bornes.MaxSize = maxi
	bornes.Parent = objet
end

local function plafondTexte(objet: GuiObject, maxi: number)
	local plafond = Instance.new("UITextSizeConstraint")
	plafond.MaxTextSize = maxi
	plafond.MinTextSize = 12
	plafond.Parent = objet
end

local function bouton(nom: string, texte: string, couleur: Color3, parent: Instance): TextButton
	local b = Instance.new("TextButton")
	b.Name = nom
	b.Text = texte
	b.Font = Enum.Font.GothamBold
	b.TextScaled = true
	b.TextColor3 = NUIT
	b.BackgroundColor3 = couleur
	b.AutoButtonColor = true
	b.Parent = parent
	arrondir(b, UDim.new(0, 10))
	local marge = Instance.new("UIPadding")
	marge.PaddingLeft = UDim.new(0, 12)
	marge.PaddingRight = UDim.new(0, 12)
	marge.PaddingTop = UDim.new(0, 6)
	marge.PaddingBottom = UDim.new(0, 6)
	marge.Parent = b
	plafondTexte(b, 22)
	return b
end

-- Légende : en haut de l'écran, pour ne pas gêner les commandes tactiles en bas,
-- et sous le bouton Inviter (y 64 à 108) pour ne pas le recouvrir.
local cadreLegende = Instance.new("Frame")
cadreLegende.Name = "Legende"
cadreLegende.AnchorPoint = Vector2.new(0.5, 0)
cadreLegende.Position = UDim2.new(0.5, 0, 0, 120)
cadreLegende.Size = UDim2.new(0.8, 0, 0, 64)
cadreLegende.BackgroundColor3 = NUIT
cadreLegende.BackgroundTransparency = 0.35
cadreLegende.Visible = false
cadreLegende.Parent = ecran
arrondir(cadreLegende, UDim.new(0, 12))
borner(cadreLegende, Vector2.new(240, 48), Vector2.new(820, 96))

local legende = Instance.new("TextLabel")
legende.Name = "Texte"
legende.BackgroundTransparency = 1
legende.Position = UDim2.fromOffset(16, 8)
legende.Size = UDim2.new(1, -32, 1, -16)
legende.Font = Enum.Font.Merriweather
legende.TextColor3 = SABLE
legende.TextScaled = true
legende.TextWrapped = true
legende.Text = ""
legende.Parent = cadreLegende
plafondTexte(legende, 28)

-- Avis court (trop loin, invitation impossible dans Studio…), sous la légende.
local avis = Instance.new("TextLabel")
avis.Name = "Avis"
avis.AnchorPoint = Vector2.new(0.5, 0)
avis.Position = UDim2.new(0.5, 0, 0, 196)
avis.Size = UDim2.new(0.6, 0, 0, 32)
avis.BackgroundTransparency = 1
avis.Font = Enum.Font.Merriweather
avis.TextColor3 = OR
avis.TextStrokeTransparency = 0.5
avis.TextScaled = true
avis.Text = ""
avis.Visible = false
avis.Parent = ecran
plafondTexte(avis, 22)

local jetonAvis = 0
local function montrerAvis(cle: string)
	jetonAvis += 1
	local jeton = jetonAvis
	avis.Text = t(cle)
	avis.Visible = true
	task.delay(3, function()
		if jeton == jetonAvis then
			avis.Visible = false
		end
	end)
end

-- Gros bouton « Éclairer », à droite, au-dessus du bouton de saut des téléphones.
local boutonEclairer = Instance.new("TextButton")
boutonEclairer.Name = "Eclairer"
boutonEclairer.AnchorPoint = Vector2.new(1, 0.5)
boutonEclairer.Position = UDim2.new(1, -28, 0.6, 0)
boutonEclairer.Size = UDim2.fromScale(0.2, 0.2)
boutonEclairer.BackgroundColor3 = OR
boutonEclairer.TextColor3 = NUIT
boutonEclairer.Font = Enum.Font.GothamBold
boutonEclairer.TextScaled = true
boutonEclairer.Text = if UserInputService.KeyboardEnabled and not UserInputService.TouchEnabled
	then t("bouton_eclairer") .. "\n(E)"
	else t("bouton_eclairer")
boutonEclairer.Visible = false
boutonEclairer.Parent = ecran
arrondir(boutonEclairer, UDim.new(0.5, 0))
borner(boutonEclairer, Vector2.new(110, 110), Vector2.new(180, 180))
plafondTexte(boutonEclairer, 28)
do
	local ratio = Instance.new("UIAspectRatioConstraint")
	ratio.AspectRatio = 1
	ratio.Parent = boutonEclairer
	local marge = Instance.new("UIPadding")
	marge.PaddingLeft = UDim.new(0.14, 0)
	marge.PaddingRight = UDim.new(0.14, 0)
	marge.PaddingTop = UDim.new(0.14, 0)
	marge.PaddingBottom = UDim.new(0.14, 0)
	marge.Parent = boutonEclairer
end
local echelleBouton = Instance.new("UIScale")
echelleBouton.Parent = boutonEclairer

-- Inviter un ami : en haut à droite.
local boutonInviter = bouton("Inviter", t("inviter"), SABLE, ecran)
boutonInviter.AnchorPoint = Vector2.new(1, 0)
boutonInviter.Position = UDim2.new(1, -16, 0, 64)
boutonInviter.Size = UDim2.fromOffset(260, 44)

-- Éclair DÉVOILÉ, au centre.
local voileBlanc = Instance.new("Frame")
voileBlanc.Name = "Eclat"
voileBlanc.Size = UDim2.fromScale(1, 1)
voileBlanc.BackgroundColor3 = Color3.new(1, 1, 1)
voileBlanc.BackgroundTransparency = 1
voileBlanc.ZIndex = 5
voileBlanc.Parent = ecran

local motDevoile = Instance.new("TextLabel")
motDevoile.Name = "Devoile"
motDevoile.AnchorPoint = Vector2.new(0.5, 0.5)
motDevoile.Position = UDim2.fromScale(0.5, 0.42)
motDevoile.Size = UDim2.fromScale(0.7, 0.16)
motDevoile.BackgroundTransparency = 1
motDevoile.Font = Enum.Font.Merriweather
motDevoile.TextColor3 = OR
motDevoile.TextStrokeColor3 = NUIT
motDevoile.TextScaled = true
motDevoile.Text = t("devoile")
motDevoile.TextTransparency = 1
motDevoile.TextStrokeTransparency = 1
motDevoile.ZIndex = 6
motDevoile.Parent = ecran
local echelleMot = Instance.new("UIScale")
echelleMot.Parent = motDevoile

-- Fin de l'essai.
local panneauFin = Instance.new("Frame")
panneauFin.Name = "Fin"
panneauFin.AnchorPoint = Vector2.new(0.5, 0.5)
panneauFin.Position = UDim2.fromScale(0.5, 0.5)
panneauFin.Size = UDim2.fromScale(0.5, 0.36)
panneauFin.BackgroundColor3 = NUIT
panneauFin.BackgroundTransparency = 0.15
panneauFin.Visible = false
panneauFin.ZIndex = 7
panneauFin.Parent = ecran
arrondir(panneauFin, UDim.new(0, 14))
borner(panneauFin, Vector2.new(300, 200), Vector2.new(560, 300))

local texteFin = Instance.new("TextLabel")
texteFin.BackgroundTransparency = 1
texteFin.Position = UDim2.fromScale(0.08, 0.08)
texteFin.Size = UDim2.fromScale(0.84, 0.45)
texteFin.Font = Enum.Font.Merriweather
texteFin.TextColor3 = SABLE
texteFin.TextScaled = true
texteFin.TextWrapped = true
texteFin.Text = t("fin_essai")
texteFin.ZIndex = 8
texteFin.Parent = panneauFin
plafondTexte(texteFin, 26)

local boutonRejouer = bouton("Recommencer", t("rejouer"), OR, panneauFin)
boutonRejouer.Position = UDim2.fromScale(0.08, 0.64)
boutonRejouer.Size = UDim2.fromScale(0.38, 0.24)
boutonRejouer.ZIndex = 8

local boutonInviterFin = bouton("InviterFin", t("inviter"), SABLE, panneauFin)
boutonInviterFin.Position = UDim2.fromScale(0.54, 0.64)
boutonInviterFin.Size = UDim2.fromScale(0.38, 0.24)
boutonInviterFin.ZIndex = 8

-- Écran d'attente des serveurs d'aiguillage.
local voileDepart = Instance.new("Frame")
voileDepart.Name = "Depart"
voileDepart.Size = UDim2.fromScale(1, 1)
voileDepart.BackgroundColor3 = NUIT
voileDepart.ZIndex = 20
voileDepart.Visible = false
voileDepart.Parent = ecran

local texteDepart = Instance.new("TextLabel")
texteDepart.AnchorPoint = Vector2.new(0.5, 0.5)
texteDepart.Position = UDim2.fromScale(0.5, 0.5)
texteDepart.Size = UDim2.fromScale(0.7, 0.12)
texteDepart.BackgroundTransparency = 1
texteDepart.Font = Enum.Font.Merriweather
texteDepart.TextColor3 = SABLE
texteDepart.TextScaled = true
texteDepart.TextWrapped = true
texteDepart.Text = t("caravane_preparation")
texteDepart.ZIndex = 21
texteDepart.Parent = voileDepart
plafondTexte(texteDepart, 30)

---------------------------------------------------------------------------
-- 3. Les légendes, lettre après lettre
---------------------------------------------------------------------------

local jetonRecit = 0

local function raconter(cles: { string })
	jetonRecit += 1
	local jeton = jetonRecit
	task.spawn(function()
		for _, cle in cles do
			if jeton ~= jetonRecit then
				return
			end
			legende.Text = t(cle)
			legende.MaxVisibleGraphemes = 0
			cadreLegende.Visible = true
			local signes = utf8.len(legende.Text) or #legende.Text
			for i = 1, signes do
				if jeton ~= jetonRecit then
					return
				end
				legende.MaxVisibleGraphemes = i
				task.wait(Config.VITESSE_ECRITURE)
			end
			legende.MaxVisibleGraphemes = -1
			task.wait(Config.DUREE_LEGENDE)
		end
		if jeton == jetonRecit then
			cadreLegende.Visible = false
		end
	end)
end

---------------------------------------------------------------------------
-- 4. Éclairer
---------------------------------------------------------------------------

local dernierGeste = 0

local function eclairer()
	if not boutonEclairer.Visible then
		return
	end
	local maintenant = os.clock()
	if maintenant - dernierGeste < Config.DELAI_ECLAIRER then
		return
	end
	dernierGeste = maintenant
	evEclairer:FireServer()

	echelleBouton.Scale = 0.88
	TweenService:Create(echelleBouton, TweenInfo.new(0.2, Enum.EasingStyle.Back, Enum.EasingDirection.Out), { Scale = 1 }):Play()
end

boutonEclairer.Activated:Connect(eclairer)

local function lierTouches(actif: boolean)
	if actif then
		ContextActionService:BindAction("IsnadEclairer", function(_, etat)
			if etat == Enum.UserInputState.Begin then
				eclairer()
			end
			return Enum.ContextActionResult.Sink
		end, false, Enum.KeyCode.E, Enum.KeyCode.ButtonX)
	else
		ContextActionService:UnbindAction("IsnadEclairer")
	end
end

local function devoiler()
	voileBlanc.BackgroundTransparency = 0.55
	TweenService:Create(voileBlanc, TweenInfo.new(0.7), { BackgroundTransparency = 1 }):Play()

	echelleMot.Scale = 0.6
	motDevoile.TextTransparency = 0
	motDevoile.TextStrokeTransparency = 0.4
	TweenService:Create(echelleMot, TweenInfo.new(0.35, Enum.EasingStyle.Back, Enum.EasingDirection.Out), { Scale = 1 }):Play()
	task.delay(1.4, function()
		TweenService:Create(motDevoile, TweenInfo.new(0.6), { TextTransparency = 1, TextStrokeTransparency = 1 }):Play()
	end)
end

---------------------------------------------------------------------------
-- 5. Inviter un compagnon de route
---------------------------------------------------------------------------

local function inviter()
	if RunService:IsStudio() then
		montrerAvis("invitation_studio")
		return
	end
	local options = Instance.new("ExperienceInviteOptions")
	local code = reseau:GetAttribute("CodeCaravane")
	if Caravane.codeValide(code) then
		options.LaunchData = Caravane.encoder(code)
	end
	local ok, peut = pcall(function()
		return SocialService:CanSendGameInviteAsync(joueur)
	end)
	if ok and peut then
		pcall(function()
			SocialService:PromptGameInvite(joueur, options)
		end)
	end
end

boutonInviter.Activated:Connect(inviter)
boutonInviterFin.Activated:Connect(inviter)
boutonRejouer.Activated:Connect(function()
	evRecommencer:FireServer()
end)

---------------------------------------------------------------------------
-- 6. Le nom des murmures, au-dessus d'eux
---------------------------------------------------------------------------

local function etiqueter(objet: Instance)
	if not objet:IsA("BasePart") then
		return
	end
	local panneau = Instance.new("BillboardGui")
	panneau.Name = "Nom"
	panneau.Size = UDim2.fromOffset(170, 30)
	panneau.StudsOffset = Vector3.new(0, 3.2, 0)
	panneau.MaxDistance = 90
	panneau.LightInfluence = 0
	panneau.Adornee = objet

	local nom = Instance.new("TextLabel")
	nom.Size = UDim2.fromScale(1, 1)
	nom.BackgroundTransparency = 1
	nom.Font = Enum.Font.Merriweather
	nom.TextColor3 = SABLE
	nom.TextStrokeTransparency = 0.5
	nom.TextScaled = true
	nom.Text = t("nom_murmure")
	nom.Parent = panneau

	panneau.Parent = objet
end

task.spawn(function()
	local dossier = workspace:WaitForChild("IsnadChimeres", 30)
	if not dossier then
		return
	end
	for _, objet in dossier:GetChildren() do
		etiqueter(objet)
	end
	dossier.ChildAdded:Connect(etiqueter)
end)

---------------------------------------------------------------------------
-- 7. Ce que dit le serveur
---------------------------------------------------------------------------

-- Au clavier, on rappelle une fois que Maj fait courir (sur téléphone, le bouton Courir se voit).
local aideCourirMontree = false
local function aiderACourir()
	if aideCourirMontree or reseau:GetAttribute("Aiguillage") then
		return
	end
	if not UserInputService.KeyboardEnabled or UserInputService.TouchEnabled then
		return
	end
	aideCourirMontree = true
	task.delay(5, montrerAvis, "aide_courir")
end

local function appliquerPhase(phase: any)
	if phase == "marche" then
		panneauFin.Visible = false
		boutonEclairer.Visible = false
		lierTouches(false)
		raconter({ "legende_lieu", "legende_marche" })
		aiderACourir()
	elseif phase == "rencontre" then
		raconter({ "legende_murmure" })
		boutonEclairer.Visible = true
		lierTouches(true)
	elseif phase == "defait" then
		boutonEclairer.Visible = false
		lierTouches(false)
		raconter({ "legende_defait" })
	elseif phase == "fin" then
		panneauFin.Visible = true
	end
end

reseau:GetAttributeChangedSignal("Phase"):Connect(function()
	appliquerPhase(reseau:GetAttribute("Phase"))
end)
if reseau:GetAttribute("Phase") ~= nil then
	appliquerPhase(reseau:GetAttribute("Phase"))
end

evMoment.OnClientEvent:Connect(function(quoi)
	if quoi == "devoile" then
		devoiler()
	elseif quoi == "loin" then
		montrerAvis("trop_loin")
	end
end)

local MESSAGES_CARAVANE = {
	preparation = "caravane_preparation",
	complete = "caravane_complete",
	echec = "caravane_echec",
	abandon = "caravane_abandon",
}

evCaravane.OnClientEvent:Connect(function(statut)
	local cle = MESSAGES_CARAVANE[statut]
	if cle then
		voileDepart.Visible = true
		texteDepart.Text = t(cle)
	end
end)

if reseau:GetAttribute("Aiguillage") then
	voileDepart.Visible = true
	boutonInviter.Visible = false
else
	-- Courir (Maj, bouton Courir, stick gauche), la vue qui s'élargit, le sable sous les pieds.
	local Course = require(script.Parent:WaitForChild("Course"))
	Course.demarrer(t)
	-- La file de chameaux qui passe au loin, derrière la lumière.
	local Horizon = require(script.Parent:WaitForChild("Horizon"))
	Horizon.demarrer()
end

---------------------------------------------------------------------------
-- 8. Essais réservés à Studio
---------------------------------------------------------------------------

if RunService:IsStudio() and Config.ESSAIS_ARABE_DANS_STUDIO then
	local Essais = require(script.Parent:WaitForChild("Essais"))
	Essais.monter(ecran)
end
