-- ISNAD sur Roblox, tranche d'essai : ce que voit et touche le joueur.
-- Légendes en machine à écrire, éclair DÉVOILÉ, invitation d'un ami, écran d'attente pendant le
-- départ de la caravane, course (module Course), combat au tour par tour (module Bataille), vent
-- et duff (module Sons, avec un bouton Musique).
-- Aucune discussion libre.

local Players = game:GetService("Players")
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local RunService = game:GetService("RunService")
local TweenService = game:GetService("TweenService")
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
local evRecommencer = reseau:WaitForChild("Recommencer") :: RemoteEvent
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

-- Pas de « Réinitialiser le personnage » : en plein combat, le témoin doit garder sa place.
-- SetCore n'est prêt qu'un peu après le lancement : on réessaie quelques fois.
task.spawn(function()
	for _ = 1, 10 do
		local ok = pcall(function()
			StarterGui:SetCore("ResetButtonCallback", false)
		end)
		if ok then
			return
		end
		task.wait(0.5)
	end
end)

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

-- Inviter un ami : en haut à droite.
local boutonInviter = bouton("Inviter", t("inviter"), SABLE, ecran)
boutonInviter.AnchorPoint = Vector2.new(1, 0)
boutonInviter.Position = UDim2.new(1, -16, 0, 64)
boutonInviter.Size = UDim2.fromOffset(260, 44)

-- Musique (le vent et le duff) : oui ou non, en haut à gauche, sous la barre de Roblox. Allumé, il
-- est doré ; éteint, sombre. Les effets restent.
local boutonMusique = bouton("Musique", t("bouton_musique"), OR, ecran)
boutonMusique.Position = UDim2.fromOffset(16, 64)
boutonMusique.Size = UDim2.fromOffset(124, 36)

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
-- 4. L'éclair DÉVOILÉ (le combat l'appelle quand le dernier voile d'une chimère tombe)
---------------------------------------------------------------------------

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
-- 6. Ce que dit le serveur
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

local Sons = require(script.Parent:WaitForChild("Sons"))
Sons.demarrer()
local function majMusique()
	local active = Sons.musiqueActive()
	boutonMusique.BackgroundColor3 = if active then OR else NUIT
	boutonMusique.TextColor3 = if active then NUIT else SABLE
	boutonMusique.BackgroundTransparency = if active then 0 else 0.35
end
majMusique()
boutonMusique.Activated:Connect(function()
	Sons.musique(not Sons.musiqueActive())
	majMusique()
end)

local phasePrecedente: any = nil
local function appliquerPhase(phase: any)
	local avant = phasePrecedente
	phasePrecedente = phase
	Sons.ambiance(if phase == "marche" then "marche" elseif phase == "rencontre" then "combat" else "calme")
	if phase == "marche" then
		panneauFin.Visible = false
		-- Revenue en marche en plein combat : tous les témoins ont fui.
		raconter(if avant == "rencontre" then { "legende_fuite", "legende_marche" } else { "legende_lieu", "legende_marche" })
		aiderACourir()
	elseif phase == "rencontre" then
		raconter({ "legende_murmure" })
	elseif phase == "defait" then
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
	-- Le combat au tour par tour : commandes, frise, barres, effets.
	local Bataille = require(script.Parent:WaitForChild("Bataille"))
	Bataille.demarrer({
		t = t,
		ecran = ecran,
		devoiler = devoiler,
		raconter = raconter,
		course = Course,
		sons = Sons,
		masquer = { boutonInviter },
	})
end

---------------------------------------------------------------------------
-- 7. Essais réservés à Studio
---------------------------------------------------------------------------

if RunService:IsStudio() and Config.ESSAIS_ARABE_DANS_STUDIO then
	local Essais = require(script.Parent:WaitForChild("Essais"))
	Essais.monter(ecran)
end
