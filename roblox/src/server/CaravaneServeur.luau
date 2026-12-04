-- La caravane fermée, côté serveur : réserver un serveur, y envoyer le joueur, réessayer si besoin.
-- Ne sert que sur la place publiée : dans Studio, les téléportations ne marchent pas et l'on joue sur place.
--
-- Serveur public (aiguillage) : personne n'y apparaît. Chaque arrivant part aussitôt :
--   - avec une invitation valide, vers la caravane de son ami ;
--   - sinon, vers une caravane neuve, rien qu'à lui et aux amis qu'il invitera.
-- Une caravane compte 4 places (le « Max Players » de la place, à régler dans Studio).

local Players = game:GetService("Players")
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local TeleportService = game:GetService("TeleportService")

local Isnad = ReplicatedStorage:WaitForChild("Isnad")
local Caravane = require(Isnad:WaitForChild("Caravane"))
local Config = require(Isnad:WaitForChild("Config"))

local reseau = ReplicatedStorage:WaitForChild("IsnadReseau")
local evCaravane = reseau:WaitForChild("Caravane") :: RemoteEvent

local CaravaneServeur = {}

local tentatives: { [Player]: number } = {}

-- Un serveur réservé n'a pas de propriétaire ; un serveur privé payant en a un.
function CaravaneServeur.estServeurReserve(): boolean
	return game.PrivateServerId ~= "" and game.PrivateServerOwnerId == 0
end

local function dire(player: Player, statut: string)
	evCaravane:FireClient(player, statut)
end

-- Réessaie plus tard (2, 4 puis 8 secondes), puis abandonne avec un message clair.
local function reessayer(player: Player, action: () -> ())
	local n = (tentatives[player] or 0) + 1
	tentatives[player] = n
	if n > Config.ESSAIS_TELEPORTATION then
		dire(player, "abandon")
		return
	end
	dire(player, "echec")
	task.delay(2 ^ n, function()
		if player.Parent then
			action()
		end
	end)
end

local function partir(player: Player, code: string)
	local options = Instance.new("TeleportOptions")
	options.ReservedServerAccessCode = code
	-- Le code voyage avec le joueur : dans la caravane, il servira aux invitations.
	options:SetTeleportData({ caravane = code })
	local ok, erreur = pcall(function()
		TeleportService:TeleportAsync(game.PlaceId, { player }, options)
	end)
	if not ok then
		warn("[ISNAD] départ refusé :", erreur)
		reessayer(player, function()
			partir(player, code)
		end)
	end
end

function CaravaneServeur.creer(player: Player)
	dire(player, "preparation")
	local ok, code = pcall(function()
		return TeleportService:ReserveServer(game.PlaceId)
	end)
	if ok and Caravane.codeValide(code) then
		partir(player, code)
		return
	end
	if ok then
		-- Le serveur est réservé mais le code ne passe pas notre contrôle : note sa forme pour ajuster Caravane.codeValide.
		warn(string.format("[ISNAD] code de caravane inattendu (%s, %d signes)", typeof(code), if type(code) == "string" then #code else 0))
	else
		warn("[ISNAD] réservation impossible :", code)
	end
	reessayer(player, function()
		CaravaneServeur.creer(player)
	end)
end

function CaravaneServeur.rejoindre(player: Player, code: string)
	dire(player, "preparation")
	partir(player, code)
end

function CaravaneServeur.ecouterEchecs()
	TeleportService.TeleportInitFailed:Connect(function(player, resultat, message, _placeId, options)
		warn("[ISNAD] téléportation échouée :", resultat, message)
		if resultat == Enum.TeleportResult.IsTeleporting then
			return
		end

		-- La caravane de l'ami est pleine ou finie : on en ouvre une nouvelle.
		if resultat == Enum.TeleportResult.GameFull then
			dire(player, "complete")
			task.delay(Config.PAUSE_CARAVANE_COMPLETE, function()
				if player.Parent then
					CaravaneServeur.creer(player)
				end
			end)
			return
		end
		if resultat == Enum.TeleportResult.GameEnded or resultat == Enum.TeleportResult.GameNotFound then
			CaravaneServeur.creer(player)
			return
		end

		-- Échec passager (réseau, trop de demandes) : on retente le même départ.
		reessayer(player, function()
			if options then
				local ok, erreur = pcall(function()
					TeleportService:TeleportAsync(game.PlaceId, { player }, options)
				end)
				if not ok then
					warn("[ISNAD] nouvel essai refusé :", erreur)
				end
			else
				CaravaneServeur.creer(player)
			end
		end)
	end)

	Players.PlayerRemoving:Connect(function(player)
		tentatives[player] = nil
	end)
end

return CaravaneServeur
