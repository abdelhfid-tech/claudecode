--!strict
-- Le son de l'essai : le vent et le duff (le tambour sur cadre), et de petits effets. Rien
-- d'autre : aucun autre instrument, aucune voix, aucun chant, et jamais de son sous une citation.
--
-- Les fichiers sont dans sons/ (format .ogg) ; outils/rendre-sons.js les rend avec les mêmes
-- recettes que la démo web. L'auteur les importe dans Roblox (Creator Hub, Audio) et recopie
-- leurs identifiants dans Config.SONS. Tant qu'un identifiant vaut 0, ce son reste muet : rien
-- ne casse, le jeu se joue en silence.
--
-- Deux groupes : Musique (le vent et le duff, que le bouton Musique coupe) et Effets.
-- Ambiances : marche (vent et duff lent), combat (vent et maqsoum vif), calme (le vent seul).

local ReplicatedStorage = game:GetService("ReplicatedStorage")
local SoundService = game:GetService("SoundService")
local TweenService = game:GetService("TweenService")

local Isnad = ReplicatedStorage:WaitForChild("Isnad")
local Config = require(Isnad:WaitForChild("Config"))

local Sons = {}

local PISTES = { vent = true, duff_marche = true, duff_combat = true }
local AMBIANCES: { [string]: { [string]: boolean } } = {
	marche = { vent = true, duff_marche = true },
	combat = { vent = true, duff_combat = true },
	calme = { vent = true },
}

local groupeMusique: SoundGroup? = nil
local pistes: { [string]: Sound } = {}
local effets: { [string]: Sound } = {}
local musiqueActive = true
local silence = false -- une citation sourcée ou le codex : la musique se tait

local function creer(nom: string, id: number, groupe: SoundGroup, boucle: boolean): Sound
	local son = Instance.new("Sound")
	son.Name = nom
	son.SoundId = "rbxassetid://" .. tostring(id)
	son.Looped = boucle
	son.Volume = if boucle then 0 else 1
	son.SoundGroup = groupe
	son.Parent = groupe
	return son
end

function Sons.demarrer()
	local musique = Instance.new("SoundGroup")
	musique.Name = "IsnadMusique"
	musique.Volume = Config.VOLUME_MUSIQUE
	musique.Parent = SoundService
	groupeMusique = musique
	local groupeEffets = Instance.new("SoundGroup")
	groupeEffets.Name = "IsnadEffets"
	groupeEffets.Volume = Config.VOLUME_EFFETS
	groupeEffets.Parent = SoundService

	for nom, id in Config.SONS do
		if type(id) == "number" and id > 0 then
			if PISTES[nom] then
				pistes[nom] = creer(nom, id, musique, true)
			else
				effets[nom] = creer(nom, id, groupeEffets, false)
			end
		end
	end
end

-- Un effet, joué pour ce joueur seulement ; plusieurs peuvent se chevaucher.
function Sons.jouer(nom: string)
	local son = effets[nom]
	if son then
		SoundService:PlayLocalSound(son)
	end
end

-- Les pistes de l'ambiance demandée montent en deux secondes ; les autres s'éteignent.
function Sons.ambiance(mode: string?)
	local voulues = if mode then AMBIANCES[mode] or {} else {}
	for nom, son in pistes do
		if voulues[nom] then
			if not son.IsPlaying then
				son.TimePosition = 0
				son:Play()
			end
			TweenService:Create(son, TweenInfo.new(2), { Volume = 1 }):Play()
		elseif son.IsPlaying then
			local fondu = TweenService:Create(son, TweenInfo.new(1.5), { Volume = 0 })
			fondu.Completed:Connect(function(etat)
				if etat == Enum.PlaybackState.Completed then
					son:Stop()
				end
			end)
			fondu:Play()
		end
	end
end

local function regler()
	if groupeMusique then
		local volume = if musiqueActive and not silence then Config.VOLUME_MUSIQUE else 0
		TweenService:Create(groupeMusique, TweenInfo.new(0.4), { Volume = volume }):Play()
	end
end

-- Le bouton Musique : coupe le vent et le duff, pas les effets.
function Sons.musique(active: boolean)
	musiqueActive = active
	regler()
end

-- Le temps d'une citation sourcée, ou du codex, la musique se tait (les effets restent).
function Sons.silence(actif: boolean)
	silence = actif
	regler()
end

function Sons.musiqueActive(): boolean
	return musiqueActive
end

return Sons
