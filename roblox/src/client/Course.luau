-- Courir, et voir les autres courir.
--
-- Clavier : maintiens Maj. Téléphone : le bouton Courir s'allume et s'éteint d'une touche.
-- Manette : clic du stick gauche, même principe. Le saut reste celui de Roblox (Espace, bouton A,
-- bouton de saut du téléphone).
--
-- La caméra recule à l'apparition pour montrer le camp et la colonne (Config.RECUL_CAMERA), et
-- retrouve après le combat le recul qu'elle avait avant.
--
-- Quand on court, la vue s'élargit un peu (sauf si le joueur a demandé moins d'animations dans ses
-- réglages Roblox) et le sable vole sous les pieds. Le sable vole aussi sous les pieds des autres
-- membres de la caravane : chaque client s'en charge pour tout le monde, le serveur n'y est pour rien.
--
-- La vitesse est réglée par le client, comme le font les jeux Roblox : le personnage appartient
-- physiquement à son joueur. Rien dans l'essai ne dépend de la vitesse (pas de course contre la
-- montre), et le serveur vérifie toujours la distance avant d'accepter un geste Éclairer.

local ContextActionService = game:GetService("ContextActionService")
local GuiService = game:GetService("GuiService")
local Players = game:GetService("Players")
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local RunService = game:GetService("RunService")
local UserInputService = game:GetService("UserInputService")

local Config = require(ReplicatedStorage:WaitForChild("Isnad"):WaitForChild("Config"))

local Course = {}

local ACTION = "IsnadCourir"
local COULEUR_SABLE = Color3.fromRGB(196, 170, 128)
local COULEUR_ALLUME = Color3.fromRGB(255, 196, 92)

local joueur = Players.LocalPlayer
local enCourse = false
local traduire: (string) -> string = function(cle)
	return cle
end

local function humanoideActuel(): Humanoid?
	local personnage = joueur.Character
	if not personnage then
		return nil
	end
	return personnage:FindFirstChildOfClass("Humanoid")
end

local function appliquer()
	local humanoide = humanoideActuel()
	if humanoide then
		humanoide.WalkSpeed = if enCourse then Config.VITESSE_COURSE else Config.VITESSE_MARCHE
	end
	-- Le bouton garde son nom ; allumé (doré), il dit qu'on court. Le changer en « Marcher »
	-- laissait croire qu'on marchait encore.
	ContextActionService:SetTitle(ACTION, traduire("bouton_courir"))
	local bouton = ContextActionService:GetButton(ACTION)
	if bouton then
		bouton.ImageColor3 = if enCourse then COULEUR_ALLUME else Color3.new(1, 1, 1)
	end
end

local function moinsDAnimations(): boolean
	local ok, reduit = pcall(function()
		return GuiService.ReducedMotionEnabled
	end)
	return ok and reduit == true
end

---------------------------------------------------------------------------
-- Le sable sous les pieds
---------------------------------------------------------------------------

type Suivi = {
	humanoide: Humanoid,
	racine: BasePart,
	poussiere: ParticleEmitter,
	enLair: boolean,
}

local suivis: { [Model]: Suivi } = {}

local function creerPoussiere(): ParticleEmitter
	local p = Instance.new("ParticleEmitter")
	p.Name = "IsnadPoussiere"
	p.Texture = "rbxasset://textures/particles/smoke_main.dds"
	p.Rate = 28
	p.Lifetime = NumberRange.new(0.45, 0.8)
	p.Speed = NumberRange.new(1.5, 4)
	p.SpreadAngle = Vector2.new(70, 70)
	p.EmissionDirection = Enum.NormalId.Top
	p.Acceleration = Vector3.new(0, -3, 0)
	p.Drag = 2
	p.Size = NumberSequence.new({
		NumberSequenceKeypoint.new(0, 0.5),
		NumberSequenceKeypoint.new(1, 1.8),
	})
	p.Transparency = NumberSequence.new({
		NumberSequenceKeypoint.new(0, 0.45),
		NumberSequenceKeypoint.new(1, 1),
	})
	p.Color = ColorSequence.new(COULEUR_SABLE)
	p.LightInfluence = 1
	p.Enabled = false
	return p
end

local function suivre(personnage: Model)
	local humanoide = personnage:WaitForChild("Humanoid", 10) :: Humanoid?
	local racine = personnage:WaitForChild("HumanoidRootPart", 10) :: BasePart?
	if not humanoide or not racine or not personnage.Parent then
		return
	end

	-- Les pieds : sous le bassin, à la hauteur des hanches (R15) ou des jambes (R6, 2 studs).
	local hauteur = if humanoide.RigType == Enum.HumanoidRigType.R15
		then humanoide.HipHeight + racine.Size.Y / 2
		else racine.Size.Y / 2 + 2
	local pieds = Instance.new("Attachment")
	pieds.Name = "IsnadPieds"
	pieds.Position = Vector3.new(0, -hauteur + 0.3, 0)
	pieds.Parent = racine

	local poussiere = creerPoussiere()
	poussiere.Parent = pieds

	suivis[personnage] = { humanoide = humanoide, racine = racine, poussiere = poussiere, enLair = false }
end

local function suivreJoueur(autre: Player)
	autre.CharacterAdded:Connect(function(personnage)
		task.spawn(suivre, personnage)
	end)
	if autre.Character then
		task.spawn(suivre, autre.Character)
	end
end

local function animerPoussiere()
	for personnage, s in suivis do
		if not personnage.Parent or not s.racine.Parent then
			suivis[personnage] = nil
			continue
		end
		local v = s.racine.AssemblyLinearVelocity
		local auSol = s.humanoide.FloorMaterial ~= Enum.Material.Air
		s.poussiere.Enabled = auSol and Vector3.new(v.X, 0, v.Z).Magnitude > Config.SEUIL_POUSSIERE
		if auSol and s.enLair then
			s.poussiere:Emit(10) -- une bouffée à l'atterrissage
		end
		s.enLair = not auSol
	end
end

---------------------------------------------------------------------------
-- La vue qui s'élargit
---------------------------------------------------------------------------

local function animerVue(dt: number)
	local camera = workspace.CurrentCamera
	if not camera then
		return
	end
	local cible = Config.CHAMP_DE_VISION
	local humanoide = humanoideActuel()
	if enCourse and humanoide and humanoide.MoveDirection.Magnitude > 0.1 and not moinsDAnimations() then
		cible = Config.CHAMP_EN_COURSE
	end
	local ecart = cible - camera.FieldOfView
	if math.abs(ecart) > 0.05 then
		camera.FieldOfView += ecart * math.min(1, dt * 6)
	end
end

---------------------------------------------------------------------------
-- Le recul de la caméra
---------------------------------------------------------------------------

-- La caméra de Roblox ramène toujours son recul entre CameraMinZoomDistance et
-- CameraMaxZoomDistance : on serre un instant les deux bornes sur le recul voulu, puis on les
-- rouvre. Le joueur garde la molette, le pincement et I/O.
local jetonRecul = 0
local function regler(distance: number)
	jetonRecul += 1
	local jeton = jetonRecul
	distance = math.clamp(distance, Config.RECUL_MIN, Config.RECUL_MAX)
	joueur.CameraMaxZoomDistance = Config.RECUL_MAX
	joueur.CameraMinZoomDistance = distance
	joueur.CameraMaxZoomDistance = distance
	task.delay(0.25, function()
		if jeton == jetonRecul then
			joueur.CameraMinZoomDistance = Config.RECUL_MIN
			joueur.CameraMaxZoomDistance = Config.RECUL_MAX
		end
	end)
end

local function reculActuel(): number?
	local camera = workspace.CurrentCamera
	if not camera or camera.CameraType ~= Enum.CameraType.Custom then
		return nil
	end
	return (camera.CFrame.Position - camera.Focus.Position).Magnitude
end

local function suivreCamera()
	local camera = workspace.CurrentCamera
	if not camera then
		return
	end
	-- Le combat prend la caméra (Scriptable) : on note le recul d'avant, on le rend ensuite.
	local avant = Config.RECUL_CAMERA
	camera:GetPropertyChangedSignal("CameraType"):Connect(function()
		if camera.CameraType == Enum.CameraType.Custom then
			task.delay(0.3, regler, avant)
		end
	end)
	RunService.Heartbeat:Connect(function()
		local r = reculActuel()
		if r then
			avant = r
		end
	end)
end

---------------------------------------------------------------------------
-- Démarrage
---------------------------------------------------------------------------

local function lier()
	ContextActionService:BindAction(ACTION, function(_, etat, entree)
		if entree.UserInputType == Enum.UserInputType.Keyboard then
			-- Clavier : on court tant que Maj est enfoncée.
			if etat == Enum.UserInputState.Begin then
				enCourse = true
			elseif etat == Enum.UserInputState.End or etat == Enum.UserInputState.Cancel then
				enCourse = false
			end
		elseif etat == Enum.UserInputState.Begin then
			-- Téléphone et manette : on touche Courir pour courir, on le retouche pour marcher.
			enCourse = not enCourse
		end
		appliquer()
		return Enum.ContextActionResult.Sink
	end, true, Enum.KeyCode.LeftShift, Enum.KeyCode.ButtonL3)
end

-- Pendant le combat, on ne court pas : le bouton Courir disparaît et l'on repasse au pas.
function Course.suspendre(oui: boolean)
	if oui then
		ContextActionService:UnbindAction(ACTION)
		enCourse = false
		local humanoide = humanoideActuel()
		if humanoide then
			humanoide.WalkSpeed = Config.VITESSE_MARCHE
		end
	else
		lier()
		appliquer()
	end
end

-- t : la fonction de traduction du client, pour le titre du bouton tactile.
function Course.demarrer(t: (string) -> string)
	traduire = t

	lier()
	appliquer()

	-- Si la fenêtre perd le focus pendant que Maj est enfoncée, on ne reste pas bloqué en course.
	UserInputService.WindowFocusReleased:Connect(function()
		if enCourse and UserInputService.KeyboardEnabled and not UserInputService.TouchEnabled then
			enCourse = false
			appliquer()
		end
	end)

	joueur.CharacterAdded:Connect(function(personnage)
		personnage:WaitForChild("Humanoid", 10)
		appliquer()
		-- À chaque apparition, la caméra recule pour montrer le camp.
		task.delay(0.3, regler, Config.RECUL_CAMERA)
	end)
	if joueur.Character then
		task.delay(0.3, regler, Config.RECUL_CAMERA)
	end
	suivreCamera()

	for _, autre in Players:GetPlayers() do
		suivreJoueur(autre)
	end
	Players.PlayerAdded:Connect(suivreJoueur)

	RunService.Heartbeat:Connect(animerPoussiere)
	RunService.RenderStepped:Connect(animerVue)
end

return Course
