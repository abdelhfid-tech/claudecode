// Écrit les photos FICTIVES des pièces du seed (BM-04) dans un dossier, pour les déposer
// dans le bucket « pieces » de la PRÉPRODUCTION (jamais en production) :
//   node scripts/pieces-fictives.mjs /chemin/vers/dossier
// Chaque fichier garde son chemin dans le bucket (<pièce>/<photo>/origine.svg et
// optimisee.svg), celui que la section « -- BM-04 » de supabase/seed.sql enregistre.
// Les dessins viennent de src/features/pieces/fictives.ts (Node 22 lit le TypeScript tel
// quel). Aucun appel réseau : le dépôt dans le bucket se fait à part, par l'équipe.
import { mkdirSync, writeFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fichiersFictifs } from '../src/features/pieces/fictives.ts'

const dossier = process.argv[2]
if (!dossier) {
  console.error('Usage : node scripts/pieces-fictives.mjs <dossier>')
  process.exit(1)
}
const racine = resolve(dossier)
let octets = 0
const fichiers = fichiersFictifs()
for (const f of fichiers) {
  const chemin = join(racine, f.chemin)
  mkdirSync(dirname(chemin), { recursive: true })
  writeFileSync(chemin, f.svg)
  octets += Buffer.byteLength(f.svg)
}
console.log(`${fichiers.length} fichiers écrits dans ${racine} (${Math.round(octets / 1024)} Ko)`)
