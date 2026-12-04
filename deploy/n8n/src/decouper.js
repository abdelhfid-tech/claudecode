// Un message Telegram par texte du brouillon, chacun entier ; un texte de plus de 3 500 caractères
// part en plusieurs messages, sans rien perdre.
const r = $input.first().json;
return (r.textes || []).flatMap((t) => decouper(t)).map((text) => ({ json: { text } }));
