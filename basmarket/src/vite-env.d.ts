/// <reference types="vite/client" />

/** Vrai quand l'application est construite en mode démonstration (doublure PGlite). */
declare const __MODE_DEMO__: boolean

/** En démo : taille en octets des fichiers de PGlite (décompressés), pour la progression du démarrage. */
declare const __TAILLE_PGLITE__: number
/** Build « artefact » : démo servie dans un cadre isolé (routeur en mémoire, sans service worker). */
declare const __CIBLE_ARTEFACT__: boolean
