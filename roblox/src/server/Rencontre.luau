-- La première rencontre : la colonne marche, les murmures surgissent, les témoins les éclairent.
-- Personne ne tombe et il n'y a pas de minuteur. Le serveur décide de tout : le client ne fait
-- que demander « éclairer », et le serveur vérifie la phase, la distance et le rythme.
--
-- Phases, publiées dans l'attribut « Phase » du dossier ReplicatedStorage.IsnadReseau :
--   marche → rencontre → defait → fin → (Recommencer) → marche

local Players = game:GetService("Players")
local ReplicatedStorage = game:GetService("ReplicatedStorage")

local Isnad = ReplicatedStorage:WaitForChild("Isnad")
local Chimere = require(Isnad:WaitForChild("Chimere"))
local Config = require(Isnad:WaitForChild("Config"))

local Monde = require(script.Parent:WaitForChild("Monde"))
local Etapes = require(script.Parent:WaitForChild("Etapes"))

local reseau = ReplicatedStorage:WaitForChild("IsnadReseau")
local evEclairer = reseau:WaitForChild("Eclairer") :: RemoteEvent
local evRecommencer = reseau:WaitForChild("Recommencer") :: RemoteEvent
local evMoment = reseau:WaitForChild("Moment") :: RemoteEvent

local Rencontre = {}

local phase = "marche"
local cycle = 0 -- numéro de la partie en cours, pour ignorer les attentes d'une partie finie
local etats: { Chimere.Etat } = {}
local corps: { [string]: BasePart } = {}
local dernierGeste: { [Player]: number } = {}
local departs: { [Player]: Vector3 } = {}

local function changerPhase(nouvelle: string)
	phase = nouvelle
	reseau:SetAttribute("Phase", nouvelle)
end

local function distanceAuSol(a: Vector3, b: Vector3): number
	return Vector3.new(a.X - b.X, 0, a.Z - b.Z).Magnitude
end

local function racine(player: Player): BasePart?
	local personnage = player.Character
	if not personnage then
		return nil
	end
	local humanoide = personnage:FindFirstChildOfClass("Humanoid")
	if not humanoide or humanoide.Health <= 0 then
		return nil
	end
	return personnage:FindFirstChild("HumanoidRootPart") :: BasePart?
end

local function surgir()
	if phase ~= "marche" then
		return
	end
	changerPhase("rencontre")

	local total = Chimere.nombrePour(#Players:GetPlayers())
	etats = {}
	corps = {}
	for rang = 1, total do
		local etat = Chimere.nouvelle(Chimere.MURMURE_DE_SOIF, "murmure" .. rang)
		table.insert(etats, etat)
		corps[etat.id] = Monde.creerChimere(etat.id, rang, total, Chimere.MURMURE_DE_SOIF.teinte)
	end

	for _, player in Players:GetPlayers() do
		Etapes.marquer(player, 3)
	end
end

local function conclure(monCycle: number)
	task.wait(Config.PAUSE_AVANT_DEFAIT)
	if cycle ~= monCycle then
		return
	end
	changerPhase("defait")

	task.wait(Config.PAUSE_AVANT_FIN)
	if cycle ~= monCycle then
		return
	end
	changerPhase("fin")
	for _, player in Players:GetPlayers() do
		Etapes.marquer(player, 5)
	end
end

local function eclairer(player: Player)
	if phase ~= "rencontre" then
		return
	end

	local maintenant = os.clock()
	if maintenant - (dernierGeste[player] or 0) < Config.DELAI_ECLAIRER then
		return
	end
	dernierGeste[player] = maintenant

	local position = racine(player)
	if not position then
		return
	end

	-- Le témoin doit être à portée d'au moins un murmure encore voilé avant qu'on lui en attribue un.
	local aPortee = false
	for _, etat in etats do
		local c = corps[etat.id]
		if not etat.devoilee and c and distanceAuSol(position.Position, c.Position) <= Config.PORTEE_ECLAIRER then
			aPortee = true
			break
		end
	end
	if not aPortee then
		evMoment:FireClient(player, "loin")
		return
	end

	local etat = Chimere.attribuer(etats, player.UserId)
	if not etat then
		return
	end

	local resultat = Chimere.eclairer(etat)
	if resultat.effet == "devoile" then
		local c = corps[etat.id]
		if c then
			Monde.dissiper(c)
			corps[etat.id] = nil
		end
		evMoment:FireAllClients("devoile", etat.id)
		Etapes.marquer(player, 4)
		if Chimere.toutesDevoilees(etats) then
			task.spawn(conclure, cycle)
		end
	elseif resultat.effet == "voile_retire" then
		evMoment:FireAllClients("voile", etat.id, resultat.restants)
	end
end

local function recommencer(_player: Player)
	if phase ~= "fin" then
		return
	end
	cycle += 1
	Monde.viderChimeres()
	etats = {}
	corps = {}
	dernierGeste = {}
	changerPhase("marche")

	for rang, player in Players:GetPlayers() do
		local personnage = player.Character
		if personnage and racine(player) then
			local decalage = Vector3.new((rang - 2.5) * 3, 3, 0)
			personnage:PivotTo(Monde.APPARITION + decalage)
		end
	end
end

-- Toutes les quarts de seconde : premier pas de chacun, et arrivée au point de rencontre.
local function veiller()
	while true do
		task.wait(0.25)
		for _, player in Players:GetPlayers() do
			local position = racine(player)
			if position then
				local depart = departs[player]
				if not depart then
					departs[player] = position.Position
				elseif distanceAuSol(position.Position, depart) > Config.PAS_MINIMUM then
					Etapes.marquer(player, 2)
				end

				if phase == "marche" and distanceAuSol(position.Position, Monde.POINT_RENCONTRE) < Config.RAYON_RENCONTRE then
					surgir()
				end
			end
		end
	end
end

function Rencontre.demarrer()
	changerPhase("marche")
	evEclairer.OnServerEvent:Connect(eclairer)
	evRecommencer.OnServerEvent:Connect(recommencer)
	Players.PlayerRemoving:Connect(function(player)
		dernierGeste[player] = nil
		departs[player] = nil
	end)
	task.spawn(veiller)
end

return Rencontre
