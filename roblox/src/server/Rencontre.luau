-- La rencontre : la colonne marche, les murmures surgissent, puis le Mirage. Le combat se joue au
-- tour par tour, avec les règles du jeu web (src/shared/Combat.luau). Personne ne tombe, et seul
-- on a tout le temps de choisir.
--
-- Le serveur décide de tout : il fait tourner le combat, attend la commande du témoin dont c'est
-- le tour, la vérifie (Combat.commande) et envoie à tous les événements à montrer, avec une vue
-- du combat qui ne dit rien des failles encore cachées.
--
-- Phases, publiées dans l'attribut « Phase » du dossier ReplicatedStorage.IsnadReseau :
--   marche → rencontre (murmures, puis Mirage) → defait → fin → (Recommencer) → marche
--
-- Messages « Combat » (serveur → clients) :
--   "debut", { vue, replique }        les chimères surgissent, chaque témoin prend sa place
--   "evenements", { evenements, vue, attente }   attente : UserId de celui qui doit choisir
--   "fin"                              le combat est fini, chacun reprend sa liberté
-- Message « Commande » (client → serveur) : action, cible, élan.

local Players = game:GetService("Players")
local ReplicatedStorage = game:GetService("ReplicatedStorage")

local Isnad = ReplicatedStorage:WaitForChild("Isnad")
local Combat = require(Isnad:WaitForChild("Combat"))
local Config = require(Isnad:WaitForChild("Config"))

local Monde = require(script.Parent:WaitForChild("Monde"))
local Etapes = require(script.Parent:WaitForChild("Etapes"))

local reseau = ReplicatedStorage:WaitForChild("IsnadReseau")
local evCommande = reseau:WaitForChild("Commande") :: RemoteEvent
local evCombat = reseau:WaitForChild("Combat") :: RemoteEvent
local evRecommencer = reseau:WaitForChild("Recommencer") :: RemoteEvent

local Rencontre = {}

local phase = "marche"
local cycle = 0 -- numéro de la partie en cours, pour ignorer les attentes d'une partie finie
local etat: Combat.Etat? = nil
local corps: { [string]: BasePart } = {}
local temoins: { [string]: Player } = {} -- identifiant de témoin → joueur
local ordre: { string } = {} -- les témoins dans l'ordre de la formation
local attente: { heros: string, commande: Combat.Commande? }? = nil
local departs: { [Player]: Vector3 } = {}

local function changerPhase(nouvelle: string)
	phase = nouvelle
	reseau:SetAttribute("Phase", nouvelle)
end

local function idDe(player: Player): string
	return "h" .. tostring(player.UserId)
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

-- Le témoin prend sa place dans la ligne, face aux chimères, et n'en bouge plus jusqu'à la fin.
local function placer(player: Player)
	local rang = table.find(ordre, idDe(player))
	local personnage = player.Character
	local pied = racine(player)
	if not rang or not personnage or not pied then
		return
	end
	local humanoide = personnage:FindFirstChildOfClass("Humanoid") :: Humanoid
	-- La hauteur du bassin au-dessus des pieds : hanches (R15) ou jambes de 2 studs (R6).
	local hauteur = if humanoide.RigType == Enum.HumanoidRigType.R15
		then humanoide.HipHeight + pied.Size.Y / 2
		else pied.Size.Y / 2 + 2
	local x = (rang - (#ordre + 1) / 2) * Monde.ECART_TEMOINS
	local sol = Monde.FORMATION + Vector3.new(x, 0, 0)
	local position = sol + Vector3.new(0, hauteur, 0)
	pied.Anchored = true
	personnage:PivotTo(CFrame.lookAt(position, position + Vector3.new(0, 0, -1)))
	Monde.armer(personnage)
end

local function liberer()
	for _, player in Players:GetPlayers() do
		if player.Character then
			Monde.desarmer(player.Character)
		end
		local pied = racine(player)
		if pied then
			pied.Anchored = false
		end
	end
end

local function creerCorps()
	assert(etat)
	local total = #etat.chimeres
	for rang, c in etat.chimeres do
		local d = Combat.DEFINITIONS[c.def]
		if d.sbire then
			corps[c.id] = Monde.creerChimere(c.id, rang, total, d.teinte, d.voiles)
		else
			corps[c.id] = Monde.creerMirage(c.id, d.teinte, d.voiles)
		end
	end
end

local function diffuser(evenements: { Combat.Evenement }, qui: Player?)
	assert(etat)
	evCombat:FireAllClients("evenements", {
		evenements = evenements,
		vue = Combat.vue(etat),
		attente = if qui then qui.UserId else nil,
	})
end

local function conclure(monCycle: number)
	task.wait(Config.PAUSE_AVANT_DEFAIT)
	if cycle ~= monCycle then
		return
	end
	evCombat:FireAllClients("fin")
	liberer()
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

-- Après l'animation : dissiper les chimères vaincues, marquer les DÉVOILÉ, lancer la vague suivante.
local function suites(evenements: { Combat.Evenement }, monCycle: number)
	for _, ev in evenements do
		if ev.type == "coup" and ev.voile == "devoile" then
			local player = temoins[ev.acteur]
			if player then
				Etapes.marquer(player, 4)
			end
		elseif ev.type == "dissipee" then
			local c = corps[ev.acteur]
			if c then
				Monde.dissiper(c)
				corps[ev.acteur] = nil
			end
		elseif ev.type == "vague" then
			task.wait(Config.PAUSE_VAGUE)
			if cycle ~= monCycle then
				return
			end
			creerCorps()
		end
	end
end

-- Attendre la commande du témoin dont c'est le tour. À plusieurs, au bout de ATTENTE_MAX
-- secondes, il se met en Garde ; s'il part, son tour passe.
local function attendreCommande(heros: string, monCycle: number): Combat.Commande?
	local enCours = { heros = heros, commande = nil }
	attente = enCours
	local debut = os.clock()
	while enCours.commande == nil do
		task.wait(0.05)
		if cycle ~= monCycle or temoins[heros] == nil or etat == nil then
			attente = nil
			return nil
		end
		if #etat.heros > 1 and os.clock() - debut > Config.ATTENTE_MAX then
			enCours.commande = { action = "garde", elan = 0 }
		end
	end
	attente = nil
	return enCours.commande
end

local function boucle(monCycle: number)
	while etat and not etat.fini and cycle == monCycle do
		local tour = Combat.debutTour(etat)
		if not tour then
			break
		end
		local evenements = tour.evenements
		if tour.choix then
			-- On montre d'abord à qui c'est le tour, puis on attend son choix.
			diffuser(evenements, temoins[tour.acteur])
			task.wait(Combat.duree(evenements, Config.DUREES))
			local commande = attendreCommande(tour.acteur, monCycle)
			if cycle ~= monCycle or not etat then
				return
			end
			if commande then
				evenements = Combat.agir(etat, tour.acteur, commande)
				diffuser(evenements, nil)
				task.wait(Combat.duree(evenements, Config.DUREES))
			else
				evenements = {}
			end
		else
			diffuser(evenements, nil)
			task.wait(Combat.duree(evenements, Config.DUREES))
		end
		if cycle ~= monCycle then
			return
		end
		suites(evenements, monCycle)
	end
	if etat and cycle == monCycle then
		if #etat.heros > 0 then
			task.spawn(conclure, monCycle)
		else
			-- Tout le monde est parti en plein combat : on remet la marche pour les suivants.
			cycle += 1
			Monde.viderChimeres()
			etat = nil
			corps = {}
			changerPhase("marche")
		end
	end
end

local function surgir()
	if phase ~= "marche" then
		return
	end
	local presents: { Player } = {}
	for _, player in Players:GetPlayers() do
		if racine(player) and #presents < 4 then
			table.insert(presents, player)
		end
	end
	if #presents == 0 then
		return
	end
	changerPhase("rencontre")

	temoins = {}
	ordre = {}
	local murmures = {}
	for _, player in presents do
		local id = idDe(player)
		temoins[id] = player
		table.insert(ordre, id)
		table.insert(murmures, "murmure")
	end
	etat = Combat.nouveau(ordre, { murmures, { "mirage" } }, Random.new():NextInteger(1, 2147483646))
	corps = {}
	creerCorps()
	for _, player in presents do
		placer(player)
		Etapes.marquer(player, 3)
	end

	evCombat:FireAllClients("debut", { vue = Combat.vue(etat :: Combat.Etat), replique = "replique_murmure" })
	task.spawn(boucle, cycle)
end

local function commander(player: Player, action: any, cible: any, elan: any)
	local enCours = attente
	if not etat or not enCours or enCours.heros ~= idDe(player) or enCours.commande ~= nil then
		return
	end
	local commande = Combat.commande(etat, idDe(player), action, cible, elan)
	if commande then
		enCours.commande = commande
	end
end

local function recommencer(_player: Player)
	if phase ~= "fin" then
		return
	end
	cycle += 1
	Monde.viderChimeres()
	etat = nil
	corps = {}
	temoins = {}
	ordre = {}
	attente = nil
	liberer()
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

local function suivrePersonnage(player: Player)
	player.CharacterAdded:Connect(function()
		-- Un témoin qui réapparaît en plein combat retrouve sa place.
		if phase == "rencontre" and temoins[idDe(player)] then
			task.spawn(function()
				local personnage = player.Character
				if personnage then
					personnage:WaitForChild("HumanoidRootPart", 5)
					personnage:WaitForChild("Humanoid", 5)
				end
				placer(player)
			end)
		end
	end)
end

function Rencontre.demarrer()
	changerPhase("marche")
	evCommande.OnServerEvent:Connect(commander)
	evRecommencer.OnServerEvent:Connect(recommencer)
	for _, player in Players:GetPlayers() do
		suivrePersonnage(player)
	end
	Players.PlayerAdded:Connect(suivrePersonnage)
	Players.PlayerRemoving:Connect(function(player)
		departs[player] = nil
		local id = idDe(player)
		if temoins[id] then
			temoins[id] = nil
			if etat then
				Combat.retirerHeros(etat, id)
			end
		end
	end)
	task.spawn(veiller)
end

return Rencontre
