-- Au loin, derrière la lumière : une file de chameaux chargés, attachés l'un à l'autre, qui passe
-- lentement d'ouest en est et recommence. Rien que des chameaux, personne dessus.
--
-- C'est un décor : chaque client le construit et l'anime pour lui seul, le serveur n'envoie rien.
-- La brume de la nuit (Atmosphere) l'adoucit ; on le voit mieux en approchant de la lumière.

local ReplicatedStorage = game:GetService("ReplicatedStorage")
local RunService = game:GetService("RunService")

local Camp = require(ReplicatedStorage:WaitForChild("Isnad"):WaitForChild("Camp"))

local Horizon = {}

local ROBE = Color3.fromRGB(96, 72, 52)
local CHARGE = Color3.fromRGB(70, 52, 40)
local CORDE = Color3.fromRGB(150, 130, 100)

type Morceau = { part: BasePart, decalage: CFrame, jambe: number? }
type Bete = { morceaux: { Morceau }, corde: BasePart }

local function piece(nom: string, taille: Vector3, couleur: Color3, ronde: boolean, parent: Instance): Part
	local p = Instance.new("Part")
	p.Name = nom
	p.Anchored = true
	p.CanCollide = false
	p.CanQuery = false
	p.CanTouch = false
	p.CastShadow = false
	p.Size = taille
	p.Color = couleur
	p.Material = Enum.Material.Fabric
	if ronde then
		local forme = Instance.new("SpecialMesh")
		forme.MeshType = Enum.MeshType.Sphere
		forme.Parent = p
	end
	p.Parent = parent
	return p
end

-- Le décalage d'une barre de a à b, dans le repère du chameau (tête vers -Z).
local function entre(a: Vector3, b: Vector3): CFrame
	return CFrame.lookAt((a + b) / 2, b)
end

local function bete(dossier: Instance, ecart: number): Bete
	local morceaux: { Morceau } = {}
	local function ajouter(nom: string, taille: Vector3, decalage: CFrame, couleur: Color3, ronde: boolean, jambe: number?)
		table.insert(morceaux, { part = piece(nom, taille, couleur, ronde, dossier), decalage = decalage, jambe = jambe })
	end

	ajouter("Corps", Vector3.new(2.6, 2.6, 5.4), CFrame.new(0, 4.6, 0.2), ROBE, true)
	ajouter("Bosse", Vector3.new(2, 1.9, 2.6), CFrame.new(0, 5.9, 0.4), ROBE, true)
	ajouter("Charge", Vector3.new(3.4, 1.3, 2.2), CFrame.new(0, 6.6, 0.4), CHARGE, false)
	local a, b = Vector3.new(0, 4.9, -2.3), Vector3.new(0, 6.6, -3.7)
	ajouter("Cou", Vector3.new(1, 1, (b - a).Magnitude), entre(a, b), ROBE, false)
	ajouter("Tete", Vector3.new(0.95, 0.95, 1.7), CFrame.new(0, 6.9, -4.3), ROBE, true)

	-- Les pattes : un pivot à la hanche, la jambe pend dessous. jambe = +1 ou -1 : le sens du pas.
	for _, cote in { -1, 1 } do
		for i, z in { -1.8, 2 } do
			local sens = if (cote == 1) == (i == 1) then 1 else -1
			ajouter("Patte", Vector3.new(0.5, 4.2, 0.5), CFrame.new(cote * 0.75, 4.2, z), ROBE, false, sens)
		end
	end

	-- La corde qui la relie à la bête de devant (ecart studs plus loin vers -Z).
	local c1, c2 = Vector3.new(0, 6.4, -4.9), Vector3.new(0, 4.6, -ecart + 3)
	local corde = piece("Corde", Vector3.new(0.1, 0.1, (c2 - c1).Magnitude), CORDE, false, dossier)
	table.insert(morceaux, { part = corde, decalage = entre(c1, c2) })

	return { morceaux = morceaux, corde = corde }
end

function Horizon.demarrer()
	local plan = Camp.CARAVANE
	local dossier = Instance.new("Folder")
	dossier.Name = "IsnadHorizon"
	dossier.Parent = workspace

	local betes: { Bete } = {}
	for _ = 1, plan.nombre do
		table.insert(betes, bete(dossier, plan.ecart))
	end

	local parcours = plan.xFin - plan.xDebut
	local temps = 0
	local parts: { BasePart } = {}
	local cadres: { CFrame } = {}

	RunService.Heartbeat:Connect(function(dt)
		temps += dt
		table.clear(parts)
		table.clear(cadres)
		for i, b in betes do
			-- La première bête mène ; chacune suit à « ecart » studs. Elles avancent vers +X.
			local avance = (temps * plan.vitesse + (plan.nombre - i) * plan.ecart) % parcours
			local x = plan.xDebut + avance
			local racine = CFrame.new(x, math.abs(math.sin(temps * 2.2 + i)) * 0.12, plan.z) * CFrame.Angles(0, -math.pi / 2, 0)
			local pas = math.sin(temps * 2.2 + i) * 0.35
			-- La bête de devant vient de repartir de l'ouest : la corde ne la relie plus à rien.
			b.corde.Transparency = if i == 1 or avance + plan.ecart > parcours then 1 else 0
			for _, m in b.morceaux do
				local cadre = racine * m.decalage
				if m.jambe then
					cadre = cadre * CFrame.Angles(pas * m.jambe, 0, 0) * CFrame.new(0, -2.1, 0)
				end
				table.insert(parts, m.part)
				table.insert(cadres, cadre)
			end
		end
		workspace:BulkMoveTo(parts, cadres, Enum.BulkMoveMode.FireCFrameChanged)
	end)
end

return Horizon
