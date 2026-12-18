/**
 * Chiffres arabes orientaux (٠-٩, U+0660–0669) et persans (۰-۹, U+06F0–06F9)
 * convertis en chiffres latins. Un clavier arabe tape les premiers : un numéro,
 * un code ou un prix saisis ainsi doivent être compris, pas effacés.
 */
export function chiffresLatins(texte: string): string {
  return texte.replace(/[\u0660-\u0669\u06F0-\u06F9]/g, (c) => String(c.charCodeAt(0) & 0xf))
}
