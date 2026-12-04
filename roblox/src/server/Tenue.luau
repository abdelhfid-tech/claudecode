-- Apparition des joueurs. Par défaut, chacun garde son avatar Roblox tel quel.
-- La robe de la colonne reste disponible, désactivée : avec Config.ROBE_DE_LA_COLONNE = true,
-- chacun garde son visage et ses cheveux, mais vêtements, t-shirts et accessoires (chapeaux,
-- ailes, armes, vêtements en couches) laissent place à une robe simple.

local Players = game:GetService("Players")
local ReplicatedStorage = game:GetService("ReplicatedStorage")

local Config = require(ReplicatedStorage:WaitForChild("Isnad"):WaitForChild("Config"))

local Tenue = {}

-- Quatre tons de laine et de lin, un par place de la caravane.
local ROBES = {
	Color3.fromRGB(214, 196, 160),
	Color3.fromRGB(176, 150, 112),
	Color3.fromRGB(196, 178, 150),
	Color3.fromRGB(150, 128, 98),
}

local function descriptionDe(userId: number): HumanoidDescription
	-- Dans Studio, en mode « Clients and Servers », les joueurs d'essai ont un UserId négatif.
	if userId > 0 then
		local ok, description = pcall(function()
			return Players:GetHumanoidDescriptionFromUserId(userId)
		end)
		if ok and description then
			return description
		end
	end
	return Instance.new("HumanoidDescription")
end

function Tenue.preparer(description: HumanoidDescription, robe: Color3): HumanoidDescription
	local ok, accessoires = pcall(function()
		return description:GetAccessories(true)
	end)
	if ok then
		local gardes = {}
		for _, accessoire in accessoires do
			if accessoire.AccessoryType == Enum.AccessoryType.Hair and not accessoire.IsLayered then
				table.insert(gardes, accessoire)
			end
		end
		pcall(function()
			description:SetAccessories(gardes, true)
		end)
	end

	description.Shirt = 0
	description.Pants = 0
	description.GraphicTShirt = 0
	description.TorsoColor = robe
	description.LeftLegColor = robe
	description.RightLegColor = robe
	return description
end

-- Fait apparaître le joueur : avec son avatar, ou en robe si le réglage est actif.
-- rang : son ordre d'arrivée (1, 2, 3…), qui choisit le ton de la robe.
function Tenue.habiller(player: Player, rang: number)
	if not Config.ROBE_DE_LA_COLONNE then
		local ok, erreur = pcall(function()
			player:LoadCharacter()
		end)
		if not ok then
			warn("[ISNAD] apparition impossible :", erreur)
		end
		return
	end

	local robe = ROBES[((rang - 1) % #ROBES) + 1]
	local description = Tenue.preparer(descriptionDe(player.UserId), robe)
	local ok, erreur = pcall(function()
		player:LoadCharacterWithHumanoidDescription(description)
	end)
	if not ok then
		warn("[ISNAD] tenue non appliquée, apparition simple :", erreur)
		pcall(function()
			player:LoadCharacter()
		end)
	end
end

return Tenue
