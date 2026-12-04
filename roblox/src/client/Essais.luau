-- Essais réservés à Studio : le rendu de l'arabe avant d'écrire la moindre ligne de l'épisode en arabe.
-- Rien de tout cela n'apparaît sur la place publiée.
--
-- Ce qu'il faut regarder :
--   1. les voyelles (harakat) restent bien placées au-dessus et au-dessous des lettres ;
--   2. pendant l'effet machine à écrire, une voyelle n'apparaît jamais seule, sans sa lettre,
--      et les lettres déjà écrites gardent leur forme liée ;
--   3. sur une ligne qui mêle français et arabe, l'ordre des mots reste lisible.
-- L'échantillon est une phrase ordinaire (une caravane dans le désert), pas une citation.

local LocalizationService = game:GetService("LocalizationService")

local Essais = {}

local ECHANTILLON = "قَافِلَةٌ فِي الصَّحْرَاءِ"
local MIXTE = "La caravane se dit قَافِلَة en arabe."

local NUIT = Color3.fromRGB(14, 16, 28)
local SABLE = Color3.fromRGB(236, 222, 190)
local GRIS = Color3.fromRGB(170, 170, 185)

local function ligne(parent: Instance, ordre: number, texte: string, taille: number, couleur: Color3, aDroite: boolean): TextLabel
	local l = Instance.new("TextLabel")
	l.LayoutOrder = ordre
	l.BackgroundTransparency = 1
	l.Size = UDim2.new(1, 0, 0, taille + 10)
	l.Font = Enum.Font.SourceSans
	l.TextSize = taille
	l.TextColor3 = couleur
	l.TextWrapped = true
	l.TextXAlignment = if aDroite then Enum.TextXAlignment.Right else Enum.TextXAlignment.Left
	l.Text = texte
	l.Parent = parent
	return l
end

function Essais.monter(ecran: ScreenGui)
	local bouton = Instance.new("TextButton")
	bouton.Name = "Essais"
	bouton.Position = UDim2.fromOffset(16, 120)
	bouton.Size = UDim2.fromOffset(150, 34)
	bouton.BackgroundColor3 = NUIT
	bouton.TextColor3 = SABLE
	bouton.Font = Enum.Font.GothamBold
	bouton.TextSize = 16
	bouton.Text = "Essais (Studio)"
	bouton.Parent = ecran

	local panneau = Instance.new("Frame")
	panneau.Name = "PanneauEssais"
	panneau.Position = UDim2.fromOffset(16, 160)
	panneau.Size = UDim2.fromOffset(440, 330)
	panneau.BackgroundColor3 = NUIT
	panneau.BackgroundTransparency = 0.1
	panneau.Visible = false
	panneau.Parent = ecran

	local marge = Instance.new("UIPadding")
	marge.PaddingLeft = UDim.new(0, 12)
	marge.PaddingRight = UDim.new(0, 12)
	marge.PaddingTop = UDim.new(0, 10)
	marge.Parent = panneau

	local liste = Instance.new("UIListLayout")
	liste.SortOrder = Enum.SortOrder.LayoutOrder
	liste.Padding = UDim.new(0, 4)
	liste.Parent = panneau

	ligne(panneau, 1, "1. Arabe vocalisé : les voyelles sont-elles bien placées ?", 16, GRIS, false)
	ligne(panneau, 2, ECHANTILLON, 34, SABLE, true)
	ligne(panneau, 3, "2. Machine à écrire : une voyelle apparaît-elle seule ?", 16, GRIS, false)
	local machine = ligne(panneau, 4, ECHANTILLON, 34, SABLE, true)
	ligne(panneau, 5, "3. Ligne mixte : l'ordre des mots est-il lisible ?", 16, GRIS, false)
	ligne(panneau, 6, MIXTE, 24, SABLE, false)
	ligne(panneau, 7, "Langue Roblox du joueur : " .. tostring(LocalizationService.RobloxLocaleId), 14, GRIS, false)

	local jeton = 0 -- chaque ouverture du panneau lance sa propre boucle ; les anciennes s'arrêtent
	bouton.Activated:Connect(function()
		panneau.Visible = not panneau.Visible
		jeton += 1
		if not panneau.Visible then
			return
		end
		local monJeton = jeton
		task.spawn(function()
			while monJeton == jeton do
				local signes = utf8.len(ECHANTILLON) or #ECHANTILLON
				for i = 0, signes do
					if monJeton ~= jeton then
						return
					end
					machine.MaxVisibleGraphemes = i
					task.wait(0.12)
				end
				machine.MaxVisibleGraphemes = -1
				task.wait(1.5)
			end
		end)
	end)
end

return Essais
