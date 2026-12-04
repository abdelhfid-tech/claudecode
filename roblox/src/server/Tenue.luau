-- La tenue de la colonne : chacun garde son visage et ses cheveux, mais porte une robe simple.
-- On retire vêtements, t-shirts et accessoires (chapeaux, ailes, armes, vêtements en couches),
-- pour que la scène reste celle d'une colonne dans le désert et non un défilé d'avatars.

local Players = game:GetService("Players")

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

-- Fait apparaître le joueur habillé pour la colonne. rang : son ordre d'arrivée (1, 2, 3…).
function Tenue.habiller(player: Player, rang: number)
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
