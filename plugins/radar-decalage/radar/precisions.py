"""Lecture des suggestions Google « sujet + lieu » : ce qui compte comme une vraie précision locale.

Une suggestion compte pour un sujet et un lieu quand elle cite le lieu et chaque mot du sujet.
On écarte ensuite :
  - les faux amis du lieu (la marque de mode Casablanca) : motif « exclude » du lieu ;
  - les autres sens du sujet (« plateau bureau », « مهندس ديكور », un café pour le matcha) :
    motif « sauf » du sujet ;
  - les précisions vides : les mêmes mots dans un autre ordre (« fes chatgpt »), ou seulement
    « maroc » en plus (« matcha fes maroc »). Elles valent la recherche nue, pas une précision.

Les mots courts (3 lettres ou moins, « ia », « the ») doivent être des mots entiers : « agence iam »
ne compte pas pour « agence ia », ni « theiere » pour « the ». Un pluriel en s ou x est toléré dans
les deux sens : « verre a the » compte pour « verres a the ».

Niveaux : 3 = au moins 3 précisions ; 2 = 1 ou 2 ; 1 = seulement la recherche nue (ou vide) ;
0 = rien. Une requête dont aucune suggestion ne cite le lieu n'est pas « absente » : Google ne dit
rien de ce lieu (aucune suggestion, ou « festival », « فاست »), elle est « non mesurée »
(voir `Lecture.mesuree`). « absent » veut dire : Google répond pour ce lieu, mais pas pour ce sujet.

La commande « radar precisions <concept> » montre chaque suggestion retenue ou écartée, pour régler
les motifs « sauf » en deux minutes.
"""

from __future__ import annotations

import re
import unicodedata
from dataclasses import dataclass, field
from typing import Any, Callable

# Mots qui n'ajoutent rien à une recherche « sujet + lieu » : une suggestion qui n'ajoute que ceux-là
# est vide (« matcha fes maroc » pour « matcha fès »).
FILLER = {"maroc", "morocco", "ma", "au", "a", "en", "du", "de", "des", "la", "le", "les", "l", "d", "in",
          "المغرب", "بالمغرب", "فالمغرب", "في", "ب"}


def norm_u(text: str) -> str:
    """Minuscules, accents latins retirés, lettres arabes gardées, tatweel et ponctuation retirées.

    La ة et la ى restent : les motifs de la configuration les écrivent (« هدية »). Pour comparer deux
    écritures (« سلة » et « سله », « مقهى » et « مقهي »), voir `plier` et `token_pattern`.
    """
    decomposed = unicodedata.normalize("NFKD", text.lower()).replace("\u0640", "")
    plain = "".join(ch for ch in decomposed if not unicodedata.combining(ch))
    return re.sub(r"[^\w]+", " ", plain).strip()


def plier(text: str) -> str:
    """Texte normalisé où ة vaut ه et ى vaut ي : deux écritures courantes du même mot arabe."""
    return text.replace("ة", "ه").replace("ى", "ي")


def _souple(word: str) -> str:
    """Motif d'un mot où ة et ه, ى et ي se valent."""
    return "".join("[ةه]" if ch in "ةه" else "[ىي]" if ch in "ىي" else re.escape(ch) for ch in word)


def token_pattern(token: str) -> str:
    """Motif d'un mot du sujet : mot entier s'il est court, début de mot sinon, pluriel toléré.
    En arabe, ة et ه, ى et ي se valent (« سلة » trouve « سله »)."""
    t = token
    if t.isascii() and len(t) > 3 and t[-1] in "sx":
        t = t[:-1]
    if t.isascii() and len(t) <= 3:
        return rf"\b{re.escape(t)}(?:s|x)?\b"
    return rf"\b{_souple(t)}"


def subject_matcher(subject: str, normalize: Callable[[str], str] = norm_u) -> Callable[[str], bool]:
    pats = [re.compile(token_pattern(t)) for t in normalize(subject).split()]
    return lambda text: all(p.search(text) for p in pats)


def residual(subject: str, text: str, normalize: Callable[[str], str] = norm_u) -> str:
    """Le texte sans les mots du sujet : ce que la recherche ajoute (« livraison », « prix »…)."""
    out = normalize(text)
    for t in normalize(subject).split():
        out = re.sub(token_pattern(t) + r"\w*", " ", out, count=1)
    return re.sub(r"\s+", " ", out).strip()


def _singular(word: str) -> str:
    return word[:-1] if word.isascii() and len(word) > 3 and word[-1] in "sx" else word


def _same_word(a: str, b: str) -> bool:
    """Même mot, au pluriel près (« verre » et « verres », « jeu » et « jeux »)."""
    return a == b or _singular(a) == _singular(b)


def is_empty(text: str, bare: str) -> bool:
    """Vrai si `text` n'ajoute à `bare` que des mots de remplissage (ordre et pluriel ignorés)."""
    left = bare.split()
    for w in text.split():
        hit = next((i for i, b in enumerate(left) if _same_word(w, b)), None)
        if hit is not None:
            left.pop(hit)
        elif w not in FILLER:
            return False
    return True


@dataclass
class Lecture:
    """Lecture d'une requête : ce qui compte, ce qui est vide, ce qui est écarté et pourquoi."""
    brutes: int = 0                                   # suggestions renvoyées par Google
    sur_lieu: int = 0                                 # suggestions qui citent le lieu (sujet ou non)
    precisions: list[str] = field(default_factory=list)
    vides: list[str] = field(default_factory=list)
    nues: list[str] = field(default_factory=list)     # la recherche nue elle-même
    ecartees: list[tuple[str, str]] = field(default_factory=list)
    autres: list[str] = field(default_factory=list)   # sans le lieu ou sans le sujet

    @property
    def mesuree(self) -> bool:
        """Google répond pour ce lieu : au moins une suggestion cite le lieu (hors faux amis)."""
        return self.sur_lieu > 0

    @property
    def nue(self) -> bool:
        return bool(self.nues)

    @property
    def locales(self) -> list[str]:
        """Suggestions qui citent le lieu et le sujet : nue, vides et précisions."""
        return self.nues + self.vides + self.precisions

    @property
    def niveau(self) -> int:
        if len(self.precisions) >= 3:
            return 3
        if self.precisions:
            return 2
        return 1 if (self.nue or self.vides) else 0


def classify(subject: str, query: str, suggestions: list[str], place_re: re.Pattern[str],
             exclude: re.Pattern[str] | None = None, sauf: re.Pattern[str] | None = None,
             normalize: Callable[[str], str] = norm_u) -> Lecture:
    """Classe chaque suggestion d'une requête « sujet + lieu »."""
    mentions = subject_matcher(subject, normalize)
    bare = normalize(query)
    out = Lecture(brutes=len(suggestions))
    for s in suggestions:
        n = normalize(s)
        if place_re.search(n) and not (exclude is not None and exclude.search(n)):
            out.sur_lieu += 1
        if not place_re.search(n) or not mentions(n):
            out.autres.append(s)
        elif exclude is not None and exclude.search(n):
            out.ecartees.append((s, "faux ami du lieu"))
        elif sauf is not None and sauf.search(n):
            out.ecartees.append((s, "autre sens du mot"))
        elif plier(n) == plier(bare):
            out.nues.append(s)
        elif is_empty(plier(n), plier(bare)):
            out.vides.append(s)
        else:
            out.precisions.append(s)
    return out


def compile_or_none(pattern: str | None) -> re.Pattern[str] | None:
    return re.compile(pattern) if pattern else None


# ---------------------------------------------------------------- commande « radar precisions »

def explain(lec: Lecture) -> list[str]:
    lines = [f"    niveau {lec.niveau}" + ("" if lec.mesuree else " (Google ne dit rien : non mesuré)")]
    if lec.nue:
        lines.append("    = recherche nue")
    lines += [f"    + {s}" for s in lec.precisions]
    lines += [f"    ~ {s}  (vide : rien de plus que le lieu)" for s in lec.vides]
    lines += [f"    - {s}  ({why})" for s, why in lec.ecartees]
    lines += [f"    · {s}  (sans le lieu ou sans le sujet)" for s in lec.autres]
    return lines


def cmd_precisions(args: Any) -> int:
    from . import assortiment, paths
    from .storage import RawStore

    cfg = assortiment.load_config()
    wanted = norm_u(args.concept)
    out = assortiment.explain_concept(RawStore(paths.data_dir()), wanted, cfg, place=args.lieu)
    if not out:
        print(f"Aucun concept « {args.concept} » dans le dernier relevé assortiment.")
        print("Donnez le nom français d'un concept, par exemple « plateau » ou « pyjama satin ».")
        return 1
    print("\n".join(out))
    print("\n+ compte · ~ vide · = nue · - écartée · · hors sujet. Un mot à écarter ? Ajoutez-le au champ « sauf »"
          " du concept dans <espace>/config/assortiment.toml.")
    return 0


def register(sub) -> None:
    p = sub.add_parser("precisions", help="suggestions retenues ou écartées pour un concept de l'assortiment")
    p.add_argument("concept", help="nom du concept (« plateau », « pyjama satin »…)")
    p.add_argument("--lieu", help="seulement ce lieu : fes, casablanca ou maroc")
    p.set_defaults(func=cmd_precisions)
