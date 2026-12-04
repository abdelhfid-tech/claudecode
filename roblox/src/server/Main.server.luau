-- ISNAD sur Roblox, tranche d'essai : la première minute de l'épisode Khâlid.
-- Point d'entrée du serveur. Il décide, pour chaque arrivant, s'il joue ici ou s'il part en caravane.

local Players = game:GetService("Players")
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local RunService = game:GetService("RunService")
local TextChatService = game:GetService("TextChatService")

-- On fait apparaître les personnages nous-mêmes (avec leur avatar, ou en robe si le réglage est actif).
Players.CharacterAutoLoads = false

local Isnad = ReplicatedStorage:WaitForChild("Isnad")
local Caravane = require(Isnad:WaitForChild("Caravane"))
local Config = require(Isnad:WaitForChild("Config"))
local reseau = ReplicatedStorage:WaitForChild("IsnadReseau")

local CaravaneServeur = require(script.Parent:WaitForChild("CaravaneServeur"))
local Etapes = require(script.Parent:WaitForChild("Etapes"))
local Monde = require(script.Parent:WaitForChild("Monde"))
local Rencontre = require(script.Parent:WaitForChild("Rencontre"))
local Tenue = require(script.Parent:WaitForChild("Tenue"))

local enStudio = RunService:IsStudio()
local serveurReserve = CaravaneServeur.estServeurReserve()
local serveurDeJeu = enStudio or serveurReserve

-- Pas de discussion libre. Le client masque la fenêtre de chat ; ici, le serveur refuse en plus
-- de distribuer le moindre message, au cas où l'interface reviendrait.
local function fermerCanal(canal: Instance)
	if canal:IsA("TextChannel") then
		canal.ShouldDeliverCallback = function()
			return false
		end
	end
end

task.spawn(function()
	local canaux = TextChatService:WaitForChild("TextChannels", 15)
	if not canaux then
		return
	end
	for _, canal in canaux:GetChildren() do
		fermerCanal(canal)
	end
	canaux.ChildAdded:Connect(fermerCanal)
end)

local prochainRang = 0

local function accueillir(player: Player, donnees: { [string]: any })
	prochainRang += 1
	local rang = prochainRang

	-- Le premier arrivé apporte le code de la caravane ; il servira aux invitations.
	local teleport = donnees.TeleportData
	if type(teleport) == "table" and reseau:GetAttribute("CodeCaravane") == nil and Caravane.codeValide(teleport.caravane) then
		reseau:SetAttribute("CodeCaravane", teleport.caravane)
	end

	Etapes.arrivee(player)

	player.CharacterAdded:Connect(function(personnage)
		local humanoide = personnage:WaitForChild("Humanoid", 10) :: Humanoid?
		if humanoide then
			humanoide.Died:Connect(function()
				task.wait(Config.DELAI_REAPPARITION)
				if player.Parent then
					Tenue.habiller(player, rang)
				end
			end)
		end
	end)

	Tenue.habiller(player, rang)
end

local function arrivee(player: Player)
	local donnees = player:GetJoinData()
	local decision = Caravane.decider({
		enStudio = enStudio,
		serveurReserve = serveurReserve,
		donneesLancement = donnees.LaunchData,
	})

	if decision.action == "jouer" then
		accueillir(player, donnees)
	elseif decision.action == "rejoindre" and decision.code then
		CaravaneServeur.rejoindre(player, decision.code)
	else
		CaravaneServeur.creer(player)
	end
end

if serveurDeJeu then
	Monde.construire()
	Rencontre.demarrer()
else
	reseau:SetAttribute("Aiguillage", true)
	CaravaneServeur.ecouterEchecs()
end

Players.PlayerAdded:Connect(arrivee)
for _, player in Players:GetPlayers() do
	task.spawn(arrivee, player)
end
