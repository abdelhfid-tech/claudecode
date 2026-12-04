-- Entonnoir d'accueil : on note chaque étape une seule fois par joueur.
-- Les chiffres apparaissent dans le Creator Dashboard (Analytics, Onboarding) un à deux jours plus tard.
-- Dans Studio, rien n'est envoyé, mais la fenêtre Output affiche le temps écoulé depuis l'arrivée :
-- c'est ainsi que tu mesures si le premier DÉVOILÉ arrive avant 60 secondes.

local AnalyticsService = game:GetService("AnalyticsService")
local Players = game:GetService("Players")
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local RunService = game:GetService("RunService")

local Config = require(ReplicatedStorage:WaitForChild("Isnad"):WaitForChild("Config"))

local Etapes = {}

local faites: { [Player]: { [number]: boolean } } = {}
local debuts: { [Player]: number } = {}

function Etapes.marquer(player: Player, numero: number)
	local deja = faites[player]
	if not deja then
		deja = {}
		faites[player] = deja
	end
	if deja[numero] then
		return
	end
	deja[numero] = true

	local nom = Config.ETAPES[numero] or ("Etape" .. numero)
	local ok, erreur = pcall(function()
		AnalyticsService:LogOnboardingFunnelStepEvent(player, numero, nom)
	end)
	if not ok and not RunService:IsStudio() then
		warn("[ISNAD] étape non enregistrée :", nom, erreur)
	end

	if RunService:IsStudio() then
		local debut = debuts[player]
		local ecoule = if debut then string.format("%.1f s", os.clock() - debut) else "?"
		print(string.format("[ISNAD] %s : étape %d (%s) après %s", player.Name, numero, nom, ecoule))
	end
end

function Etapes.arrivee(player: Player)
	debuts[player] = os.clock()
	Etapes.marquer(player, 1)
end

Players.PlayerRemoving:Connect(function(player)
	faites[player] = nil
	debuts[player] = nil
end)

return Etapes
