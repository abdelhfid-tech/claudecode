-- ISNAD sur Roblox, tranche d'essai : ce que voit et touche le joueur.
-- Légendes en machine à écrire, éclair DÉVOILÉ, invitation d'un ami, écran d'attente pendant le
-- départ de la caravane, course (module Course), combat au tour par tour (module Bataille), vent
-- et duff (module Sons, avec un bouton Musique), mini-carte et boussole des étoiles (module Carte).
-- Aucune discussion libre.

local Players = game:GetService("Players")
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local RunService = game:GetService("RunService")
local TweenService = game:GetService("TweenService")
local SocialService = game:GetService("SocialService")
local StarterGui = game:GetService("StarterGui")
local TextChatService = game:GetService("TextChatService")
local LocalizationService = game:GetService("LocalizationService")
local GuiService = game:GetService("GuiService")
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

local H = require(script.Parent:WaitForChild("Habillage"))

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

-- Tout l'écran du jeu sous un même cadre, réduit sur téléphone (voir Habillage.echelle).
local racine = Instance.new("Frame")
racine.Name = "Interface"
racine.BackgroundTransparency = 1
racine.Size = UDim2.fromScale(1, 1)
racine.Parent = ecran
local echelle = H.echelle(racine)

-- Légende : en haut, au centre, sous la barre de Roblox, pour ne pas gêner les commandes tactiles.
local cadreLegende = Instance.new("Frame")
cadreLegende.Name = "Legende"
cadreLegende.AnchorPoint = Vector2.new(0.5, 0)
cadreLegende.Size = UDim2.new(1, -40, 0, 0)
cadreLegende.AutomaticSize = Enum.AutomaticSize.Y
cadreLegende.BackgroundColor3 = H.TRAIT
cadreLegende.BackgroundTransparency = 0.25
cadreLegende.Visible = false
cadreLegende.Parent = racine
H.coins(cadreLegende, 18)
H.trait(cadreLegende, 3)
H.marges(cadreLegende, 22, 22, 10, 12)
local bornesLegende = Instance.new("UISizeConstraint")
bornesLegende.MaxSize = Vector2.new(720, math.huge)
bornesLegende.Parent = cadreLegende

local legende = H.texte("Texte", cadreLegende, H.TITRE, 26, H.BLANC)
legende.Size = UDim2.new(1, 0, 0, 0)
legende.AutomaticSize = Enum.AutomaticSize.Y
legende.TextXAlignment = Enum.TextXAlignment.Center
H.contourTexte(legende, 2.5)

-- Avis court (nouvelle page du codex, invitation impossible dans Studio…) : une pastille au centre.
local avis = Instance.new("Frame")
avis.Name = "Avis"
avis.AnchorPoint = Vector2.new(0.5, 0)
avis.Size = UDim2.new()
avis.AutomaticSize = Enum.AutomaticSize.XY
avis.BackgroundColor3 = H.INDIGO
avis.Visible = false
avis.ZIndex = 12
avis.Parent = racine
H.coins(avis, 999)
H.trait(avis, 3)
H.marges(avis, 10, 18, 8, 8)
local listeAvis = Instance.new("UIListLayout")
listeAvis.FillDirection = Enum.FillDirection.Horizontal
listeAvis.VerticalAlignment = Enum.VerticalAlignment.Center
listeAvis.Padding = UDim.new(0, 10)
listeAvis.SortOrder = Enum.SortOrder.LayoutOrder
listeAvis.Parent = avis
local pointAvis = H.texte("Point", avis, H.TITRE, 17, H.TRAIT)
pointAvis.LayoutOrder = 1
pointAvis.Text = "!"
pointAvis.Size = UDim2.fromOffset(28, 28)
pointAvis.TextXAlignment = Enum.TextXAlignment.Center
pointAvis.TextYAlignment = Enum.TextYAlignment.Center
pointAvis.BackgroundTransparency = 0
pointAvis.BackgroundColor3 = H.OR
pointAvis.ZIndex = 12
H.coins(pointAvis, 14)
H.trait(pointAvis, 2.5)
local texteAvis = H.texte("Texte", avis, H.TITRE, 18, H.BLANC)
texteAvis.LayoutOrder = 2
texteAvis.AutomaticSize = Enum.AutomaticSize.XY
texteAvis.Size = UDim2.new()
texteAvis.TextWrapped = false
texteAvis.ZIndex = 12
H.contourTexte(texteAvis, 2)
local echelleAvis = Instance.new("UIScale")
echelleAvis.Parent = avis

local jetonAvis = 0
local function montrerTexte(texte: string)
	jetonAvis += 1
	local jeton = jetonAvis
	texteAvis.Text = texte
	avis.Visible = true
	echelleAvis.Scale = 0.8
	TweenService:Create(echelleAvis, TweenInfo.new(0.35, Enum.EasingStyle.Back, Enum.EasingDirection.Out), { Scale = 1 }):Play()
	task.delay(3, function()
		if jeton == jetonAvis then
			avis.Visible = false
		end
	end)
end
local function montrerAvis(cle: string)
	montrerTexte(t(cle))
end

-- En haut à droite : la musique, puis inviter un ami.
local coinDroit = Instance.new("Frame")
coinDroit.Name = "Boutons"
coinDroit.AnchorPoint = Vector2.new(1, 0)
coinDroit.BackgroundTransparency = 1
coinDroit.Size = UDim2.new()
coinDroit.AutomaticSize = Enum.AutomaticSize.XY
coinDroit.Parent = racine
local listeBoutons = Instance.new("UIListLayout")
listeBoutons.FillDirection = Enum.FillDirection.Horizontal
listeBoutons.HorizontalAlignment = Enum.HorizontalAlignment.Right
listeBoutons.VerticalAlignment = Enum.VerticalAlignment.Top
listeBoutons.Padding = UDim.new(0, 10)
listeBoutons.SortOrder = Enum.SortOrder.LayoutOrder
listeBoutons.Parent = coinDroit

-- Musique (le vent et le duff) : allumée, le bouton est doré ; éteinte, indigo. Les effets restent.
local boutonMusique = H.bouton("Musique", t("bouton_musique"), "or_", coinDroit, 19)
boutonMusique.LayoutOrder = 1
boutonMusique.Size = UDim2.fromOffset(128, 52)

local boutonInviter = H.bouton("Inviter", t("inviter"), "vert", coinDroit, 19)
boutonInviter.LayoutOrder = 2
boutonInviter.Size = UDim2.fromOffset(190, 52)

-- La mini-carte et la boussole des étoiles, sous les boutons (module Carte, monté plus bas).
local boussole: Frame? = nil

-- Sous la barre de Roblox : la marge du haut est en vrais pixels, l'échelle la divise.
local function placerHaut()
	local haut = (GuiService:GetGuiInset().Y + 10) / echelle.Scale
	coinDroit.Position = UDim2.new(1, -16, 0, haut)
	if boussole then
		boussole.Position = UDim2.new(1, -16, 0, haut + 68)
	end
	cadreLegende.Position = UDim2.new(0.5, 0, 0, haut + 66)
	avis.Position = UDim2.new(0.5, 0, 0, haut + 150)
end
echelle:GetPropertyChangedSignal("Scale"):Connect(placerHaut)
placerHaut()

-- Éclair DÉVOILÉ, au centre.
local voileBlanc = Instance.new("Frame")
voileBlanc.Name = "Eclat"
voileBlanc.Size = UDim2.fromScale(1, 1)
voileBlanc.BackgroundColor3 = Color3.new(1, 1, 1)
voileBlanc.BackgroundTransparency = 1
voileBlanc.ZIndex = 5
voileBlanc.Parent = racine

local motDevoile = H.texte("Devoile", racine, H.TITRE, 72, H.OR)
motDevoile.AnchorPoint = Vector2.new(0.5, 0.5)
motDevoile.Position = UDim2.fromScale(0.5, 0.42)
motDevoile.Size = UDim2.new(1, 0, 0, 90)
motDevoile.TextXAlignment = Enum.TextXAlignment.Center
motDevoile.TextYAlignment = Enum.TextYAlignment.Center
motDevoile.Text = t("devoile")
motDevoile.TextTransparency = 1
motDevoile.ZIndex = 6
local contourDevoile = Instance.new("UIStroke")
contourDevoile.Thickness = 5
contourDevoile.Color = H.TRAIT
contourDevoile.Transparency = 1
contourDevoile.Parent = motDevoile
local echelleMot = Instance.new("UIScale")
echelleMot.Parent = motDevoile

-- Fin du chapitre : un panneau, le chapitre suivant, Rejouer et Inviter.
local panneauFin = H.panneau("Fin", racine, 22, true)
panneauFin.AnchorPoint = Vector2.new(0.5, 0.5)
panneauFin.Position = UDim2.fromScale(0.5, 0.5)
panneauFin.Size = UDim2.new(1, -40, 0, 0)
panneauFin.Visible = false
panneauFin.ZIndex = 7
local bornesFin = Instance.new("UISizeConstraint")
bornesFin.MaxSize = Vector2.new(520, math.huge)
bornesFin.Parent = panneauFin
local contenuFin = Instance.new("Frame")
contenuFin.Name = "Contenu"
contenuFin.BackgroundTransparency = 1
contenuFin.Size = UDim2.new(1, 0, 0, 0)
contenuFin.AutomaticSize = Enum.AutomaticSize.Y
contenuFin.Parent = H.fond(panneauFin)
H.marges(contenuFin, 26, 26, 30, 26)
local listeFin = Instance.new("UIListLayout")
listeFin.HorizontalAlignment = Enum.HorizontalAlignment.Center
listeFin.Padding = UDim.new(0, 12)
listeFin.SortOrder = Enum.SortOrder.LayoutOrder
listeFin.Parent = contenuFin

local texteFin = H.texte("Titre", contenuFin, H.TITRE, 36, H.OR)
texteFin.LayoutOrder = 1
texteFin.Size = UDim2.new(1, 0, 0, 0)
texteFin.AutomaticSize = Enum.AutomaticSize.Y
texteFin.TextXAlignment = Enum.TextXAlignment.Center
texteFin.Text = t("fin_essai")
H.contourTexte(texteFin, 3)

local suiteFin = H.texte("Suite", contenuFin, H.LECTURE_GRASSE, 19, H.SABLE)
suiteFin.LayoutOrder = 2
suiteFin.Size = UDim2.new(1, 0, 0, 0)
suiteFin.AutomaticSize = Enum.AutomaticSize.Y
suiteFin.TextXAlignment = Enum.TextXAlignment.Center
suiteFin.Text = t("fin_suite")
H.contourTexte(suiteFin, 1.5)

local rangeeFin = Instance.new("Frame")
rangeeFin.Name = "Boutons"
rangeeFin.LayoutOrder = 3
rangeeFin.BackgroundTransparency = 1
rangeeFin.Size = UDim2.new(1, 0, 0, 62)
rangeeFin.Parent = contenuFin
local listeRangee = Instance.new("UIListLayout")
listeRangee.FillDirection = Enum.FillDirection.Horizontal
listeRangee.HorizontalAlignment = Enum.HorizontalAlignment.Center
listeRangee.VerticalAlignment = Enum.VerticalAlignment.Bottom
listeRangee.Padding = UDim.new(0, 12)
listeRangee.Parent = rangeeFin

local boutonRejouer = H.bouton("Recommencer", t("rejouer"), "vert", rangeeFin, 22)
boutonRejouer.Size = UDim2.fromOffset(190, 58)
local boutonInviterFin = H.bouton("InviterFin", t("inviter"), "or_", rangeeFin, 20)
boutonInviterFin.Size = UDim2.fromOffset(210, 58)

-- Écran d'attente des serveurs d'aiguillage.
local voileDepart = Instance.new("Frame")
voileDepart.Name = "Depart"
voileDepart.Size = UDim2.fromScale(1, 1)
voileDepart.BorderSizePixel = 0
voileDepart.ZIndex = 20
voileDepart.Visible = false
voileDepart.Parent = racine
H.degrade(voileDepart, Color3.fromRGB(32, 30, 78), Color3.fromRGB(10, 12, 26))

local texteDepart = H.texte("Texte", voileDepart, H.TITRE, 30, H.BLANC)
texteDepart.AnchorPoint = Vector2.new(0.5, 0.5)
texteDepart.Position = UDim2.fromScale(0.5, 0.5)
texteDepart.Size = UDim2.new(1, -60, 0, 0)
texteDepart.AutomaticSize = Enum.AutomaticSize.Y
texteDepart.TextXAlignment = Enum.TextXAlignment.Center
texteDepart.Text = t("caravane_preparation")
texteDepart.ZIndex = 21
H.contourTexte(texteDepart, 2.5)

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
	contourDevoile.Transparency = 0
	TweenService:Create(echelleMot, TweenInfo.new(0.35, Enum.EasingStyle.Back, Enum.EasingDirection.Out), { Scale = 1 }):Play()
	task.delay(1.4, function()
		TweenService:Create(motDevoile, TweenInfo.new(0.6), { TextTransparency = 1 }):Play()
		TweenService:Create(contourDevoile, TweenInfo.new(0.6), { Transparency = 1 }):Play()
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
	H.teinter(boutonMusique, if Sons.musiqueActive() then "or_" else "indigo")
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
	if phase == "camp" then
		panneauFin.Visible = false
	elseif phase == "marche" then
		panneauFin.Visible = false
		-- Revenue en marche en plein combat : tous les témoins ont fui. Arrivé en pleine marche (un
		-- ami invité), on rappelle où l'on est.
		raconter(if avant == "rencontre"
			then { "legende_fuite", "legende_marche" }
			elseif avant == "depart" then { "legende_marche" }
			else { "legende_lieu", "legende_marche" })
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
	-- Le récit : les gens du camp, la fenêtre de dialogue, la carte, la citation, la quête, le codex.
	local Dialogue = require(script.Parent:WaitForChild("Dialogue"))
	Dialogue.demarrer({
		t = t,
		langue = langue,
		ecran = ecran,
		sons = Sons,
		course = Course,
		raconter = raconter,
		avis = montrerTexte,
	})
	-- La mini-carte et la boussole des étoiles du jeu : où l'on est, où mène la quête.
	local Carte = require(script.Parent:WaitForChild("Carte"))
	boussole = Carte.demarrer({
		langue = langue,
		parent = racine,
		objectif = Dialogue.objectif,
		occupe = Dialogue.occupe,
	})
	placerHaut()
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
		masquer = { coinDroit },
	})
end

---------------------------------------------------------------------------
-- 7. Essais réservés à Studio
---------------------------------------------------------------------------

if RunService:IsStudio() and Config.ESSAIS_ARABE_DANS_STUDIO then
	local Essais = require(script.Parent:WaitForChild("Essais"))
	Essais.monter(ecran)
end
