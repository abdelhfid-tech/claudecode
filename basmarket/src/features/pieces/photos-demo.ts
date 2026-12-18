import type { PGlite } from '@electric-sql/pglite'
import { fichiersFictifsDemo } from './fictives'

/**
 * Dépose les photos fictives des pièces du seed dans la doublure du stockage
 * (demo.fichiers), comme si l'équipe les avait envoyées : la démo et les tests
 * les montrent sans réseau. Sans effet sur un fichier déjà là (écriture unique, R2).
 */
export async function deposerPhotosFictives(db: PGlite): Promise<number> {
  const r = await db.query<{ n: number }>(
    `with x as (
       insert into demo.fichiers (bucket, chemin, type_mime, donnees)
       select bucket, chemin, type_mime, donnees
         from jsonb_to_recordset($1::jsonb) as f(bucket text, chemin text, type_mime text, donnees text)
       on conflict (bucket, chemin) do nothing
       returning 1)
     select count(*)::int as n from x`,
    [JSON.stringify(fichiersFictifsDemo())],
  )
  return r.rows[0]?.n ?? 0
}
