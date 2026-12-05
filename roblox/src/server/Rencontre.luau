-- La rencontre : la colonne marche, les murmures surgissent, puis le Mirage. Le combat se joue au
-- tour par tour, avec les règles du jeu web (src/shared/Combat.luau). Personne ne tombe, et seul
-- on a tout le temps de choisir.
--
-- Le serveur décide de tout : il fait tourner le combat, attend la commande du témoin dont c'est
-- le tour, la vérifie (Combat.commande) et envoie à tous les événements à montrer, avec une vue
-- du combat qui ne dit rien des failles encore cachées.
--
-- Phases, publiées dans l'attribut « Phase » du dossier ReplicatedStorage.IsnadReseau :
--   camp → lisiere → depart → marche → rencontre (murmures, puis Mirage) → defait → fin
--   → (Recommencer) → camp
--   camp : on parle aux gens de Qurâqir ; le conseil chez Râfi' fini (message « Recit » "conseil"),
--     la tête de la colonne gagne la lisière. lisiere : un témoin entre dans le cercle de la
--     lisière, le départ se joue. depart : chacun lit la scène du départ et sa citation ; quand
--     tous l'ont lue (« Recit » "depart_lu"), ou au bout de Config.ATTENTE_DEPART, la tête de la
--     colonne part devant, attend au-delà de la lumière, et la marche commence. defait : elle
--     revient au-devant des témoins.
--   Si tous les témoins fuient (ou partent), la rencontre s'arrête et la marche reprend.
--
-- Fuite : le témoin quitte le combat. Il retrouve sa liberté, sans épée, à Config.RECUL_FUITE
-- studs derrière sa place, hors du rayon de la rencontre ; les autres continuent sans lui.
--
-- Messages « Combat » (serveur → clients) :
--   "debut", { vue, replique }        les chimères surgissent, chaque témoin prend sa place
--   "evenements", { evenements, vue, attente }   attente : UserId de celui qui doit choisir
--   "fin"                              le combat est fini (ou on l'a fui), chacun reprend sa liberté
-- Message « Commande » (client → serveur) : action, cible, élan.
-- Message « Recit » (client → serveur) : "conseil" (le conseil chez Râfi' est fini), "depart_lu".

local Players = game:GetService("Players")
local ReplicatedStorage = game:GetService("ReplicatedStorage")

local Isnad = ReplicatedStorage:WaitForChild("Isnad")
local Combat = require(Isnad:WaitForChild("Combat"))
local Config = require(Isnad:WaitForChild("Config"))
local Recit = require(Isnad:WaitForChild("Recit"))

local Monde = require(script.Parent:WaitForChild("Monde"))
local Etapes = require(script.Parent:WaitForChild("Etapes"))
local Personnages = require(script.Parent:WaitForChild("Personnages"))

local reseau = ReplicatedStorage:WaitForChild("IsnadReseau")
local evCommande = reseau:WaitForChild("Commande") :: RemoteEvent
local evCombat = reseau:WaitForChild("Combat") :: RemoteEvent
local evRecommencer = reseau:WaitForChild("Recommencer") :: RemoteEvent
local evRecit = reseau:WaitForChild("Recit") :: RemoteEvent

local Rencontre = {}

local phase = "camp"
local cycle = 0 -- numéro de la partie en cours, pour ignorer les attentes d'une partie finie
local etat: Combat.Etat? = nil
local corps: { [string]: BasePart } = {}
local temoins: { [string]: Player } = {} -- identifiant de témoin → joueur
local ordre: { string } = {} -- les témoins dans l'ordre de la formation
local attente: { heros: string, commande: Combat.Commande? }? = nil
local departs: { [Player]: Vector3 } = {}
local lus: { [Player]: boolean } = {} -- ceux qui ont lu la scène du départ
local partir: () -> ()

local function changerPhase(nouvelle: string)
	phase = nouvelle
	reseau:SetAttribute("Phase", nouvelle)
	-- On parle aux gens du camp au camp et à la lisière, pas ailleurs.
	Personnages.invites(nouvelle == "camp" or nouvelle == "lisiere")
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

-- La place du témoin dans la ligne, au sol.
local function placeAuSol(player: Player): Vector3?
	local rang = table.find(ordre, idDe(player))
	if not rang then
		return nil
	end
	local x = (rang - (#ordre + 1) / 2) * Monde.ECART_TEMOINS
	return Monde.FORMATION + Vector3.new(x, 0, 0)
end

-- Poser le personnage debout sur ce point du sol, tourné vers les chimères (-Z).
local function poser(player: Player, sol: Vector3)
	local personnage = player.Character
	local pied = racine(player)
	if not personnage or not pied then
		return
	end
	local humanoide = personnage:FindFirstChildOfClass("Humanoid") :: Humanoid
	-- La hauteur du bassin au-dessus des pieds : hanches (R15) ou jambes de 2 studs (R6).
	local hauteur = if humanoide.RigType == Enum.HumanoidRigType.R15
		then humanoide.HipHeight + pied.Size.Y / 2
		else pied.Size.Y / 2 + 2
	local position = sol + Vector3.new(0, hauteur, 0)
	personnage:PivotTo(CFrame.lookAt(position, position + Vector3.new(0, 0, -1)))
end

-- Le témoin prend sa place dans la ligne, face aux chimères, et n'en bouge plus jusqu'à la fin.
local function placer(player: Player)
	local sol = placeAuSol(player)
	local personnage = player.Character
	local pied = racine(player)
	if not sol or not personnage or not pied then
		return
	end
	pied.Anchored = true
	poser(player, sol)
	Monde.armer(personnage)
end

-- Le témoin a fui : il n'est plus des nôtres pour ce combat. Il pose l'épée et se retrouve
-- derrière la ligne, libre, là où son écran l'a fait courir.
local function eloigner(player: Player)
	local sol = placeAuSol(player)
	temoins[idDe(player)] = nil
	evCombat:FireClient(player, "fin")
	local personnage = player.Character
	if personnage then
		Monde.desarmer(personnage)
	end
	if sol then
		poser(player, sol + Vector3.new(0, 0, Config.RECUL_FUITE))
	end
	local pied = racine(player)
	if pied then
		pied.Anchored = false
	end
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
	-- Khâlid, Râfi', Dirâr et Al-Qa'qâ', qui attendaient au-delà de la lumière, reviennent vers la colonne.
	Personnages.retrouver()

	task.wait(Config.PAUSE_AVANT_FIN)
	if cycle ~= monCycle then
		return
	end
	changerPhase("fin")
	for _, player in Players:GetPlayers() do
		Etapes.marquer(player, 5)
	end
end

-- Après l'animation : dissiper les chimères vaincues, marquer les DÉVOILÉ, libérer ceux qui ont
-- fui, lancer la vague suivante.
local function suites(evenements: { Combat.Evenement }, monCycle: number)
	for _, ev in evenements do
		if ev.type == "fuite" then
			local player = temoins[ev.acteur]
			if player then
				eloigner(player)
			end
		elseif ev.type == "coup" and ev.voile == "devoile" then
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
			-- Tout le monde a fui ou est parti en plein combat : les chimères s'effacent et la marche
			-- reprend. Elles surgiront de nouveau quand quelqu'un reviendra vers la lumière.
			cycle += 1
			evCombat:FireAllClients("fin")
			liberer()
			Monde.viderChimeres()
			etat = nil
			corps = {}
			temoins = {}
			ordre = {}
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
	Personnages.auCamp()
	changerPhase("camp")

	for rang, player in Players:GetPlayers() do
		local personnage = player.Character
		if personnage and racine(player) then
			local decalage = Vector3.new((rang - 2.5) * 3, 3, 0)
			personnage:PivotTo(Monde.APPARITION + decalage)
		end
	end
end

---------------------------------------------------------------------------
-- Le camp, la lisière, le départ
---------------------------------------------------------------------------

local LISIERE = Vector3.new(Recit.LISIERE.centre.x, 0, Recit.LISIERE.centre.z)

-- La marche commence : la tête de la colonne part devant, dans la nuit.
local function marcher(monCycle: number)
	if phase ~= "depart" or cycle ~= monCycle then
		return
	end
	changerPhase("marche")
	Personnages.partirTete()
end

-- Un témoin entre dans le cercle de la lisière : chacun lit la scène du départ.
partir = function()
	if phase ~= "lisiere" then
		return
	end
	lus = {}
	changerPhase("depart")
	task.delay(Config.ATTENTE_DEPART, marcher, cycle)
end

local function toutLu(): boolean
	for _, player in Players:GetPlayers() do
		if not lus[player] then
			return false
		end
	end
	return true
end

local function surRecit(player: Player, quoi: any)
	if quoi == "conseil" and phase == "camp" then
		-- Le conseil se tient auprès de Râfi' : on vérifie que le joueur y est bien.
		local rafi = Personnages.position("rafi")
		local pied = racine(player)
		if not rafi or not pied or distanceAuSol(pied.Position, rafi) > Recit.RAYON_PAROLE + 6 then
			return
		end
		changerPhase("lisiere")
		Personnages.aLaLisiere()
	elseif quoi == "depart_lu" and phase == "depart" then
		lus[player] = true
		if toutLu() then
			marcher(cycle)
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
				elseif phase == "lisiere" and distanceAuSol(position.Position, LISIERE) < Recit.LISIERE.rayon then
					partir()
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
	Personnages.construire()
	changerPhase("camp")
	evCommande.OnServerEvent:Connect(commander)
	evRecommencer.OnServerEvent:Connect(recommencer)
	evRecit.OnServerEvent:Connect(surRecit)
	for _, player in Players:GetPlayers() do
		suivrePersonnage(player)
	end
	Players.PlayerAdded:Connect(suivrePersonnage)
	Players.PlayerRemoving:Connect(function(player)
		departs[player] = nil
		lus[player] = nil
		-- Celui qui part ne retient plus les autres au départ (une fois sorti de la liste).
		task.defer(function()
			if phase == "depart" and toutLu() then
				marcher(cycle)
			end
		end)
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
